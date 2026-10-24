import io
import uuid
from datetime import timedelta
from unittest.mock import patch

import stripe
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from PIL import Image
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from client.models import AICalorieLog, Client, PremiumSubscription
from marketplace.stripe_utils import verify_stripe_payment_intent
from users.models import User
from utils.upload_security import validate_and_normalize_meal_image


class BackendErrorSanitizationTests(TestCase):
    """A2 regression tests ensuring backend views and helpers never return raw str(e) or stack text."""

    def setUp(self):
        self.api = APIClient()
        self.user = User.objects.create_user(
            email="sanitize_test@example.com",
            username="sanitize_test",
            role="client",
        )
        self.client_profile = Client.objects.create(user=self.user, is_premium=True)
        PremiumSubscription.objects.create(
            client=self.client_profile,
            status="active",
            end_date=timezone.now() + timedelta(days=30),
            transaction_number=uuid.uuid4().hex,
        )
        self.api.force_authenticate(user=self.user)

    @patch("client.views.get_nutrition_data")
    def test_manual_calorie_log_never_leaks_raw_exception_string(self, mock_nutrition):
        mock_nutrition.side_effect = RuntimeError("SECRET_UPSTREAM_HOST:9999 connection refused")
        res = self.api.post(
            "/api/v1/client/calorie-tracker/manual/",
            {
                "meal_type": "lunch",
                "ingredients": [{"name": "rice", "mass_grams": 150}],
            },
            format="json",
        )
        self.assertEqual(res.status_code, 503)
        self.assertNotIn("SECRET_UPSTREAM_HOST", str(res.data))
        self.assertEqual(res.data.get("code"), "NUTRITION_API_UNAVAILABLE")

    @patch("client.apiNinja.get_nutrition_data")
    def test_ai_calorie_confirm_never_leaks_raw_exception_string(self, mock_nutrition):
        mock_nutrition.side_effect = RuntimeError("INTERNAL_TRACE_987654")
        log = AICalorieLog.objects.create(
            client=self.client_profile,
            meal_type="dinner",
            entry_type="ai_photo",
            status=AICalorieLog.Status.PENDING_USER_REVIEW,
        )
        res = self.api.post(
            f"/api/v1/client/calorie-tracker/ai/{log.id}/confirm/",
            {
                "meal_type": "dinner",
                "user_final_log": [{"name": "chicken", "mass_grams": 200}],
            },
            format="json",
        )
        self.assertEqual(res.status_code, 503)
        self.assertNotIn("INTERNAL_TRACE_987654", str(res.data))
        self.assertEqual(res.data.get("code"), "NUTRITION_API_ERROR")

    @patch("stripe.PaymentIntent.retrieve")
    def test_verify_stripe_payment_intent_never_leaks_raw_stripe_exception(self, mock_retrieve):
        mock_retrieve.side_effect = stripe.error.APIConnectionError(
            "RAW_STRIPE_SOCKET_DETAIL_XYZ"
        )
        with self.settings(STRIPE_SECRET_KEY="sk_test_dummy_valid_key_for_unit_test"):
            with self.assertRaises(ValidationError) as ctx:
                verify_stripe_payment_intent(
                    payment_intent_id="pi_real_12345",
                    expected_amount=25.0,
                    expected_currency="usd",
                    expected_user_id=self.user.id,
                    expected_checkout_id="chk_123",
                )
        self.assertNotIn("RAW_STRIPE_SOCKET_DETAIL_XYZ", str(ctx.exception.detail))

    def test_upload_security_never_leaks_raw_exception_message(self):
        buf = io.BytesIO()
        Image.new("RGB", (100, 100), color="green").save(buf, format="JPEG")
        upload = SimpleUploadedFile("meal.jpg", buf.getvalue(), content_type="image/jpeg")

        with patch.object(Image.Image, "save", side_effect=RuntimeError("RAW_PILLOW_INTERNAL_ERR_42")):
            with self.assertRaises(ValidationError) as ctx:
                validate_and_normalize_meal_image(upload)
        self.assertNotIn("RAW_PILLOW_INTERNAL_ERR_42", str(ctx.exception.detail))
