from pathlib import Path
from unittest.mock import patch
from django.conf import settings
from django.core.cache import cache, caches
from django.core.checks.registry import registry
from django.db import connection
from django.test import RequestFactory, TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient, APIRequestFactory

from client.views import (
    AICalorieActiveView,
    AICalorieBurstThrottle,
    AICalorieStatusView,
    AICalorieSubmitView,
)
from marketplace.checkout_views import (
    CheckoutConfirmView,
    CheckoutCreateView,
    StripeWebhookView,
)
from nutriplatform.checks import (
    NUTRIPLATFORM_CHECK_TAG,
    check_database_runtime_role,
    check_production_secrets_and_modes,
)
from users.models import User
from users.throttles import (
    AIStatusPollingThrottle,
    DefaultAnonRateThrottle,
    DefaultUserRateThrottle,
    LoginCompositeThrottle,
    LoginIPThrottle,
    MediaServingRateThrottle,
    PaymentCheckoutRateThrottle,
    RegistrationRateThrottle,
    get_axes_username,
    get_client_ip,
)
from users.views import RegisterClientView, RegisterNutritionistView
from utils.media_views import AuthoritativeMediaServeView


class HostAndTransportSettingsTests(TestCase):
    """Item 1 & Review 6: Host, transport, proxy, HSTS, and cookie settings."""

    def setUp(self):
        self.factory = RequestFactory()

    def test_allowed_hosts_rejects_wildcard_and_unlisted_host(self):
        self.assertNotIn("*", settings.ALLOWED_HOSTS)
        for required_host in ("localhost", "127.0.0.1", "backend", "frontend"):
            self.assertIn(required_host, settings.ALLOWED_HOSTS)

        resp = self.client.get("/api/v1/health/live/", HTTP_HOST="evil.attacker.example")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_hsts_and_ssl_redirect_defaults(self):
        self.assertFalse(settings.SECURE_SSL_REDIRECT)
        self.assertFalse(settings.SECURE_HSTS_PRELOAD)
        self.assertEqual(settings.SECURE_HSTS_SECONDS, 0)

    def test_spoofed_x_forwarded_proto_ignored_when_untrusted(self):
        with override_settings(SECURE_PROXY_SSL_HEADER=None):
            req = self.factory.get("/api/v1/health/live/", HTTP_X_FORWARDED_PROTO="https")
            self.assertFalse(req.is_secure())
            self.assertEqual(req.scheme, "http")

    def test_cookie_security_flags_configured(self):
        self.assertTrue(settings.SESSION_COOKIE_HTTPONLY)
        self.assertTrue(settings.CSRF_COOKIE_HTTPONLY)
        self.assertEqual(settings.SESSION_COOKIE_SAMESITE, "Lax")
        self.assertEqual(settings.CSRF_COOKIE_SAMESITE, "Lax")


class ClientIpAndAxesLockoutTests(TestCase):
    """Item 2 & Review 1, 3, 4: Proxy-aware client IP extraction, shared-IP effect, and django-axes lockout."""

    def setUp(self):
        self.factory = APIRequestFactory()
        cache.clear()
        try:
            caches["ratelimit"].clear()
        except Exception:
            pass
        self.user_a = User.objects.create_user(
            username="axes_victim_a",
            email="victim_a@example.com",
            password="ValidPassword123!",
            role="client",
        )
        self.user_b = User.objects.create_user(
            username="axes_innocent_b",
            email="innocent_b@example.com",
            password="ValidPassword123!",
            role="client",
        )

    def tearDown(self):
        from axes.models import AccessAttempt
        AccessAttempt.objects.all().delete()
        cache.clear()

    def test_get_client_ip_ignores_spoofed_headers_when_num_proxies_zero(self):
        with override_settings(NUM_PROXIES=0, TRUST_CF_CONNECTING_IP=False):
            req = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="10.20.30.40",
                HTTP_X_FORWARDED_FOR="1.1.1.1, 2.2.2.2",
                HTTP_CF_CONNECTING_IP="3.3.3.3",
            )
            self.assertEqual(get_client_ip(req), "10.20.30.40")

    def test_get_client_ip_selects_rightmost_trusted_hop_when_num_proxies_positive(self):
        with override_settings(NUM_PROXIES=1, TRUST_CF_CONNECTING_IP=False):
            req = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="172.18.0.5",
                HTTP_X_FORWARDED_FOR="198.51.100.99, 203.0.113.42",
            )
            self.assertEqual(get_client_ip(req), "203.0.113.42")

        with override_settings(NUM_PROXIES=2, TRUST_CF_CONNECTING_IP=False):
            req2 = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="172.18.0.5",
                HTTP_X_FORWARDED_FOR="198.51.100.99, 203.0.113.42, 10.0.0.2",
            )
            self.assertEqual(get_client_ip(req2), "203.0.113.42")

    def test_get_client_ip_handles_short_and_absent_xff_without_index_error_or_trusting_client_value(self):
        with override_settings(NUM_PROXIES=2, TRUST_CF_CONNECTING_IP=False):
            # XFF shorter than NUM_PROXIES (only 1 hop when 2 proxies are expected): must NOT trust 198.51.100.99
            req_short = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="172.18.0.5",
                HTTP_X_FORWARDED_FOR="198.51.100.99",
            )
            self.assertEqual(get_client_ip(req_short), "172.18.0.5")

            # Empty XFF header
            req_empty = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="172.18.0.5",
                HTTP_X_FORWARDED_FOR=" , ",
            )
            self.assertEqual(get_client_ip(req_empty), "172.18.0.5")

            # Absent XFF header
            req_absent = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="172.18.0.5",
            )
            self.assertEqual(get_client_ip(req_absent), "172.18.0.5")

    @override_settings(RATELIMIT_ENABLE=True, NUM_PROXIES=0, THROTTLE_RATE_REGISTRATION="5/minute")
    def test_shared_remote_addr_exhausts_ip_bucket_across_distinct_clients_when_num_proxies_zero(self):
        """
        Review Item 1: With TRUSTED_PROXY_HOPS=0 / NUM_PROXIES=0, all visitors behind Next.js
        present the same REMOTE_ADDR (e.g. 172.18.0.6) to Django, sharing IP-scoped buckets.
        """
        cache.clear()
        visitor_1 = APIClient()
        visitor_2 = APIClient()
        shared_proxy_ip = "172.18.0.6"
        reg_url = "/api/v1/auth/register/client/"

        # Visitor 1 makes 3 registration attempts (even with different spoofed XFF headers)
        for i in range(3):
            resp = visitor_1.post(
                reg_url,
                {},
                REMOTE_ADDR=shared_proxy_ip,
                HTTP_X_FORWARDED_FOR=f"198.51.100.{10 + i}",
            )
            self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Visitor 2 makes 2 registration attempts from the same Next.js container REMOTE_ADDR
        for i in range(2):
            resp = visitor_2.post(
                reg_url,
                {},
                REMOTE_ADDR=shared_proxy_ip,
                HTTP_X_FORWARDED_FOR=f"203.0.113.{20 + i}",
            )
            self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Visitor 2's 3rd attempt (6th total from shared_proxy_ip) hits the 5/min registration IP limit (429)
        resp_6 = visitor_2.post(
            reg_url,
            {},
            REMOTE_ADDR=shared_proxy_ip,
            HTTP_X_FORWARDED_FOR="203.0.113.99",
        )
        self.assertEqual(resp_6.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    @override_settings(AXES_ENABLED=True, RATELIMIT_ENABLE=False, NUM_PROXIES=0)
    def test_axes_locks_out_targeted_username_on_shared_ip_without_locking_out_other_user(self):
        self.assertEqual(settings.AXES_LOCKOUT_PARAMETERS, [["username", "ip_address"]])
        self.assertEqual(settings.AXES_USERNAME_FORM_FIELD, "email")

        api_client = APIClient()
        shared_ip = "203.0.113.88"
        login_url = "/api/v1/auth/login/"

        # 5 failed login attempts against victim_a@example.com from shared_ip
        for _ in range(5):
            resp = api_client.post(
                login_url,
                {"email": "victim_a@example.com", "password": "WrongPassword!"},
                format="json",
                REMOTE_ADDR=shared_ip,
            )
            self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_429_TOO_MANY_REQUESTS))

        # Subsequent login attempt for victim_a@example.com with a VALID password is refused during lockout (429)
        locked_resp = api_client.post(
            login_url,
            {"email": "victim_a@example.com", "password": "ValidPassword123!"},
            format="json",
            REMOTE_ADDR=shared_ip,
        )
        self.assertEqual(locked_resp.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertIn(b"TOO_MANY_REQUESTS", locked_resp.content)

        # Innocent user B on the exact same shared IP can still log in with HTTP 200 OK
        innocent_resp = api_client.post(
            login_url,
            {"email": "innocent_b@example.com", "password": "ValidPassword123!"},
            format="json",
            REMOTE_ADDR=shared_ip,
        )
        self.assertEqual(innocent_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(innocent_resp.data["status"], "success")

    @override_settings(AXES_ENABLED=True, RATELIMIT_ENABLE=False, NUM_PROXIES=0)
    def test_email_case_and_whitespace_normalized_in_axes_and_composite_throttle(self):
        throttle = LoginCompositeThrottle()
        req_upper = self.factory.post(
            "/api/v1/auth/login/",
            {"email": "  ViCtIm_A@ExAmPlE.cOm  ", "password": "any"},
            format="json",
            REMOTE_ADDR="203.0.113.91",
        )
        req_lower = self.factory.post(
            "/api/v1/auth/login/",
            {"email": "victim_a@example.com", "password": "any"},
            format="json",
            REMOTE_ADDR="203.0.113.91",
        )
        self.assertEqual(throttle.get_cache_key(req_upper, None), throttle.get_cache_key(req_lower, None))
        self.assertEqual(
            get_axes_username(req_upper, {"email": "  ViCtIm_A@ExAmPlE.cOm  "}),
            "victim_a@example.com",
        )

        # 5 failed attempts with varying case/whitespace lock out the normalized account in django-axes
        api_client = APIClient()
        variants = [
            "VICTIM_A@EXAMPLE.COM",
            "  victim_a@example.com ",
            "Victim_A@Example.com",
            "victim_a@EXAMPLE.com  ",
            "  VICTIM_a@example.COM",
        ]
        for variant in variants:
            api_client.post(
                "/api/v1/auth/login/",
                {"email": variant, "password": "WrongPassword!"},
                format="json",
                REMOTE_ADDR="203.0.113.91",
            )

        locked_resp = api_client.post(
            "/api/v1/auth/login/",
            {"email": "victim_a@example.com", "password": "ValidPassword123!"},
            format="json",
            REMOTE_ADDR="203.0.113.91",
        )
        self.assertEqual(locked_resp.status_code, status.HTTP_429_TOO_MANY_REQUESTS)


class ScopedThrottlingAndFailOpenTests(TestCase):
    """Item 3 & Review 4: Scoped DRF throttles, dynamic settings rates, webhook 200-burst, media 429, and real Redis-down fail-open."""

    def setUp(self):
        self.factory = APIRequestFactory()
        cache.clear()
        self.user = User.objects.create_user(
            username="throttle_user",
            email="throttle_user@example.com",
            password="Password123!",
            role="client",
        )

    def tearDown(self):
        from axes.models import AccessAttempt
        AccessAttempt.objects.all().delete()
        cache.clear()

    def test_view_throttle_scope_assignments_and_webhook_exemption(self):
        self.assertEqual(StripeWebhookView.throttle_classes, [])
        self.assertEqual(AuthoritativeMediaServeView.throttle_classes, [MediaServingRateThrottle])
        self.assertEqual(AICalorieStatusView.throttle_classes, [AIStatusPollingThrottle])
        self.assertEqual(AICalorieActiveView.throttle_classes, [AIStatusPollingThrottle])
        self.assertEqual(AICalorieSubmitView.throttle_classes, [AICalorieBurstThrottle])
        self.assertEqual(CheckoutCreateView.throttle_classes, [PaymentCheckoutRateThrottle])
        self.assertEqual(CheckoutConfirmView.throttle_classes, [PaymentCheckoutRateThrottle])
        self.assertEqual(RegisterClientView.throttle_classes, [RegistrationRateThrottle])
        self.assertEqual(RegisterNutritionistView.throttle_classes, [RegistrationRateThrottle])

    def test_drf_throttles_use_default_fail_open_cache_alias(self):
        throttle = DefaultUserRateThrottle()
        self.assertIs(throttle.cache, cache)
        self.assertTrue(caches["default"]._ignore_exceptions)

    def test_every_throttle_reads_rate_dynamically_from_settings(self):
        throttle_specs = [
            (DefaultAnonRateThrottle, "THROTTLE_RATE_ANON", "11/minute"),
            (DefaultUserRateThrottle, "THROTTLE_RATE_USER", "22/minute"),
            (MediaServingRateThrottle, "THROTTLE_RATE_MEDIA_SERVING", "33/minute"),
            (AIStatusPollingThrottle, "THROTTLE_RATE_AI_STATUS_POLL", "44/minute"),
            (PaymentCheckoutRateThrottle, "THROTTLE_RATE_PAYMENT_CHECKOUT", "7/minute"),
            (RegistrationRateThrottle, "THROTTLE_RATE_REGISTRATION", "3/minute"),
            (LoginCompositeThrottle, "THROTTLE_RATE_LOGIN_COMPOSITE", "4/minute"),
            (LoginIPThrottle, "THROTTLE_RATE_LOGIN_IP", "9/hour"),
            (AICalorieBurstThrottle, "AI_BURST_PER_MINUTE_PER_USER", 8),
        ]
        for cls, setting_key, custom_val in throttle_specs:
            with self.subTest(throttle=cls.__name__):
                with override_settings(**{setting_key: custom_val}):
                    instance = cls()
                    expected = f"{custom_val}/minute" if isinstance(custom_val, int) else custom_val
                    self.assertEqual(instance.get_rate(), expected)

    @override_settings(
        RATELIMIT_ENABLE=True,
        THROTTLE_RATE_ANON="5/minute",
        THROTTLE_RATE_USER="5/minute",
    )
    def test_200_rapid_stripe_webhook_posts_are_not_throttled(self):
        api_client = APIClient()
        webhook_url = "/api/v1/checkout/webhook/"
        status_codes = []
        for _ in range(200):
            resp = api_client.post(
                webhook_url,
                data=b"{}",
                content_type="application/json",
                REMOTE_ADDR="198.51.100.77",
            )
            status_codes.append(resp.status_code)

        self.assertNotIn(status.HTTP_429_TOO_MANY_REQUESTS, status_codes)
        self.assertEqual(status_codes.count(status.HTTP_400_BAD_REQUEST), 200)

    @override_settings(
        RATELIMIT_ENABLE=True,
        AXES_ENABLED=False,
        THROTTLE_RATE_LOGIN_IP="20/hour",
        THROTTLE_RATE_LOGIN_ACCOUNT="100/minute",
    )
    def test_login_ip_throttle_blocks_21st_attempt_per_hour_from_single_ip_across_different_usernames(self):
        """
        Browser Pass Item 4: LoginIPThrottle (20/hour) blocks the 21st login attempt/hour
        from one IP across 21 different usernames/emails.
        """
        cache.clear()
        api_client = APIClient()
        login_url = "/api/v1/auth/login/"
        ip = "198.51.100.88"

        for idx in range(20):
            resp = api_client.post(
                login_url,
                {
                    "email": f"distinct_user_{idx}@example.com",
                    "password": "WrongPassword123!",
                },
                format="json",
                REMOTE_ADDR=ip,
            )
            self.assertEqual(
                resp.status_code,
                status.HTTP_401_UNAUTHORIZED,
                f"Attempt {idx + 1} from {ip} should not be throttled yet",
            )

        resp_21 = api_client.post(
            login_url,
            {
                "email": "distinct_user_20@example.com",
                "password": "WrongPassword123!",
            },
            format="json",
            REMOTE_ADDR=ip,
        )
        self.assertEqual(resp_21.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    @override_settings(
        RATELIMIT_ENABLE=False,
        TESTING=True,
        PAYMENTS_MODE="fake",
        STRIPE_SECRET_KEY="",
    )
    def test_client_cannot_forge_demo_seeded_marker_through_any_checkout_endpoint(self):
        """
        Browser Pass Item 4: A client cannot forge the demo_seeded marker through any
        checkout endpoint (/api/v1/checkout/create/, /api/v1/checkout/session/,
        /api/v1/marketplace/checkout/session/) across SUBSCRIPTION, MEAL_PLAN, and CONSULTATION.
        """
        import datetime
        from client.models import Client
        from nutritionist.models import Nutritionist
        from marketplace.models import Plan, CheckoutSession

        client_user = User.objects.create_user(
            username="forger_client",
            email="forger_client@example.com",
            password="Password123!",
            role="client",
            is_active=True,
        )
        Client.objects.create(user=client_user, is_premium=False)

        nutri_user = User.objects.create_user(
            username="target_nutri",
            email="target_nutri@example.com",
            password="Password123!",
            role="nutritionist",
            is_active=True,
        )
        nutritionist = Nutritionist.objects.create(
            user=nutri_user,
            approval_status="approved",
            consultation_price=45.0,
        )
        plan = Plan.objects.create(
            creator=nutritionist,
            title="Verified Plan",
            description="Plan desc",
            plan_type="public-predefined",
            status="approved",
            price=29.99,
            duration_days=7,
            content_json=[],
        )

        from rest_framework_simplejwt.tokens import RefreshToken

        api_client = APIClient()
        access_token = str(RefreshToken.for_user(client_user).access_token)
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        forged_meta = {
            "demo_seeded": True,
            "source": "seed_demo_accounts",
            "appointment_date": (datetime.date.today() + datetime.timedelta(days=5)).isoformat(),
            "start_time": "10:00",
            "end_time": "11:00",
            "consultation_type": "advice_only",
        }

        endpoints_and_payloads = [
            (
                "/api/v1/checkout/create/",
                {
                    "item_type": "SUBSCRIPTION",
                    "item_id": 1,
                    "demo_seeded": True,
                    "metadata": forged_meta,
                },
            ),
            (
                "/api/v1/checkout/session/",
                {
                    "item_type": "MEAL_PLAN",
                    "item_id": plan.id,
                    "demo_seeded": True,
                    "metadata": forged_meta,
                },
            ),
            (
                "/api/v1/marketplace/checkout/session/",
                {
                    "item_type": "CONSULTATION",
                    "item_id": nutritionist.nutritionist_id,
                    "demo_seeded": True,
                    "metadata": forged_meta,
                },
            ),
        ]

        for endpoint, payload in endpoints_and_payloads:
            resp = api_client.post(endpoint, payload, format="json")
            self.assertEqual(
                resp.status_code,
                status.HTTP_201_CREATED,
                f"Expected 201 on {endpoint} ({payload['item_type']}), got {resp.status_code}: {resp.data}",
            )
            checkout_id = resp.data["data"]["checkout_id"]
            session = CheckoutSession.objects.get(checkout_id=checkout_id)
            self.assertNotIn("demo_seeded", session.metadata or {})
            self.assertNotEqual((session.metadata or {}).get("source"), "seed_demo_accounts")

    @override_settings(RATELIMIT_ENABLE=True, THROTTLE_RATE_MEDIA_SERVING="3/minute")
    def test_media_serving_throttle_returns_429_when_rate_exceeded(self):
        cache.clear()
        media_root = Path(settings.MEDIA_ROOT)
        media_root.mkdir(parents=True, exist_ok=True)
        default_avatar = media_root / "default_avatar.png"
        created_temp = False
        if not default_avatar.exists():
            default_avatar.write_bytes(
                b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
                b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0"
                b"\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0\x00\x00\x00\x00IEND\xaeB`\x82"
            )
            created_temp = True

        try:
            api_client = APIClient()
            for i in range(3):
                resp = api_client.get("/media/default_avatar.png", REMOTE_ADDR="198.51.100.55")
                self.assertEqual(resp.status_code, status.HTTP_200_OK, f"Request {i+1} should succeed")
                if getattr(resp, "file_to_stream", None):
                    resp.file_to_stream.close()

            resp_4 = api_client.get("/media/default_avatar.png", REMOTE_ADDR="198.51.100.55")
            if getattr(resp_4, "file_to_stream", None):
                resp_4.file_to_stream.close()
            self.assertEqual(resp_4.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        finally:
            if created_temp and default_avatar.exists():
                default_avatar.unlink()

    @override_settings(
        RATELIMIT_ENABLE=True,
        AXES_ENABLED=True,
        NUM_PROXIES=0,
        CACHES={
            "default": {
                "BACKEND": "django_redis.cache.RedisCache",
                "LOCATION": "redis://127.0.0.1:6399/1",
                "OPTIONS": {
                    "CLIENT_CLASS": "django_redis.client.DefaultClient",
                    "IGNORE_EXCEPTIONS": True,
                    "SOCKET_CONNECT_TIMEOUT": 1,
                    "SOCKET_TIMEOUT": 1,
                },
            },
            "ratelimit": {
                "BACKEND": "django_redis.cache.RedisCache",
                "LOCATION": "redis://127.0.0.1:6399/2",
                "OPTIONS": {
                    "CLIENT_CLASS": "django_redis.client.DefaultClient",
                    "IGNORE_EXCEPTIONS": False,
                    "SOCKET_CONNECT_TIMEOUT": 1,
                    "SOCKET_TIMEOUT": 1,
                },
            },
        },
    )
    def test_fail_open_when_redis_actually_unreachable_and_axes_still_protects_login(self):
        """
        Review Item 4: With Redis unreachable on port 6399 (real socket refusal, no mock):
        1. DRF throttles fail open without HTTP 500s.
        2. django-axes (backed by PostgreSQL AxesDatabaseHandler) still locks out login after 5 failures!
        """
        api_client = APIClient()
        login_url = "/api/v1/auth/login/"
        ip = "203.0.113.199"

        # 5 failed login attempts fail open past DRF throttles (401, no 500) and record in PostgreSQL via axes
        for _ in range(5):
            resp = api_client.post(
                login_url,
                {"email": "throttle_user@example.com", "password": "WrongPassword!"},
                format="json",
                REMOTE_ADDR=ip,
            )
            self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_429_TOO_MANY_REQUESTS))

        # 6th attempt with valid password is still locked out (429) by django-axes DB handler despite Redis being down
        locked_resp = api_client.post(
            login_url,
            {"email": "throttle_user@example.com", "password": "Password123!"},
            format="json",
            REMOTE_ADDR=ip,
        )
        self.assertEqual(locked_resp.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    @override_settings(
        RATELIMIT_ENABLE=True,
        THROTTLE_RATE_USER="2/minute",
        THROTTLE_RATE_AI_STATUS_POLL="4/minute",
    )
    def test_ai_status_polling_replaces_default_throttles_and_does_not_drain_user_bucket(self):
        """
        AICalorieStatusView and AICalorieActiveView replace DEFAULT_THROTTLE_CLASSES with
        [AIStatusPollingThrottle] instead of adding to them. Polling at the max status-poll
        rate (4/min) must NOT drain the general 'user' bucket (2/min).
        """
        import uuid
        from datetime import timedelta
        from django.utils import timezone
        from client.models import Client, PremiumSubscription

        client_profile = Client.objects.create(user=self.user, is_premium=True)
        PremiumSubscription.objects.create(
            client=client_profile,
            status="active",
            end_date=timezone.now() + timedelta(days=30),
            transaction_number=uuid.uuid4().hex,
        )
        cache.clear()
        api_client = APIClient()
        api_client.force_authenticate(user=self.user)

        # 4 rapid status polls succeed (exceeding THROTTLE_RATE_USER="2/minute")
        for _ in range(4):
            poll_resp = api_client.get("/api/v1/client/calorie-tracker/ai/active/")
            self.assertEqual(poll_resp.status_code, status.HTTP_200_OK)

        # 5th status poll hits the ai_status_poll scope limit (429)
        poll_throttled = api_client.get("/api/v1/client/calorie-tracker/ai/active/")
        self.assertEqual(poll_throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

        # Meanwhile, the general 'user' bucket is completely untouched (0 of 2 used)
        for _ in range(2):
            me_resp = api_client.get("/api/v1/client/profile/")
            self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        me_throttled = api_client.get("/api/v1/client/profile/")
        self.assertEqual(me_throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS)


@override_settings(
    RATELIMIT_ENABLE=True,
    CACHES={
        "default": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": "redis://127.0.0.1:6399/1",
            "OPTIONS": {
                "CLIENT_CLASS": "django_redis.client.DefaultClient",
                "IGNORE_EXCEPTIONS": True,
                "SOCKET_CONNECT_TIMEOUT": 1,
                "SOCKET_TIMEOUT": 1,
            },
        },
        "ratelimit": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": "redis://127.0.0.1:6399/2",
            "OPTIONS": {
                "CLIENT_CLASS": "django_redis.client.DefaultClient",
                "IGNORE_EXCEPTIONS": False,
                "SOCKET_CONNECT_TIMEOUT": 1,
                "SOCKET_TIMEOUT": 1,
            },
        },
    },
)
class AllThrottlesFailOpenDeadRedisTests(TestCase):
    """Every throttle class allows the request (no exception) when Redis is really unreachable (port 6399, no mocks)."""

    def test_every_throttle_class_fails_open_against_real_dead_redis_port(self):
        from rest_framework.parsers import JSONParser
        from rest_framework.request import Request

        # Prove Redis is genuinely dead: the non-ignoring alias raises on a real socket refusal.
        with self.assertRaises(Exception):
            caches["ratelimit"].get("probe")

        user = User.objects.create_user(
            username="failopen_user", email="failopen_user@example.com", password="Password123!", role="client"
        )
        raw = APIRequestFactory().post(
            "/api/v1/auth/login/",
            {"email": "failopen_user@example.com", "password": "Password123!"},
            format="json",
            REMOTE_ADDR="203.0.113.77",
        )
        req = Request(raw, parsers=[JSONParser()])
        req.user = user

        classes = (
            DefaultAnonRateThrottle,
            DefaultUserRateThrottle,
            MediaServingRateThrottle,
            AIStatusPollingThrottle,
            PaymentCheckoutRateThrottle,
            RegistrationRateThrottle,
            LoginCompositeThrottle,
            LoginIPThrottle,
        )
        for cls in classes:
            with self.subTest(throttle=cls.__name__):
                self.assertTrue(cls().allow_request(req, None))
        # Repeated calls still never throttle or raise while the store is down
        for _ in range(30):
            self.assertTrue(DefaultUserRateThrottle().allow_request(req, None))

class BootChecksTests(TestCase):
    """Item 4 & Review 4: One distinct test per boot check (E001-E005, W001, E006, break-glass, restricted role)."""

    VALID_PROD_SETTINGS = {
        "DEBUG": False,
        "TESTING": False,
        "PAYMENTS_MODE": "stripe",
        "SECRET_KEY": "s" * 50,
        "AI_SERVICE_SECRET_KEY": "a" * 32,
        "AI_SERVICE_SECRET_KEYS": "",
        "ENCRYPTION_PRIMARY_KEY": "e" * 44,
        "FIELD_ENCRYPTION_KEYS": [],
        "STRIPE_SECRET_KEY": "sk_live_" + "x" * 24,
        "STRIPE_WEBHOOK_SECRET": "whsec_" + "y" * 24,
    }

    def test_nutriplatform_tag_registered_for_secret_db_and_ai_checks(self):
        tagged_checks = [
            check
            for check in registry.get_checks(include_deployment_checks=False)
            if NUTRIPLATFORM_CHECK_TAG in getattr(check, "tags", ())
        ]
        check_names = {c.__name__ for c in tagged_checks}
        self.assertIn("check_production_secrets_and_modes", check_names)
        self.assertIn("check_database_runtime_role", check_names)
        self.assertIn("check_ai_pipeline_settings", check_names)

    def test_boot_check_e001_secret_key(self):
        cfg = {**self.VALID_PROD_SETTINGS, "SECRET_KEY": "django-insecure-weak-key"}
        with override_settings(**cfg):
            errors = check_production_secrets_and_modes(None)
            self.assertEqual([e.id for e in errors], ["nutriplatform.E001"])

    def test_boot_check_e002_ai_service_secret(self):
        cfg = {**self.VALID_PROD_SETTINGS, "AI_SERVICE_SECRET_KEY": "0123456789abcdef0123456789abcdef"}
        with override_settings(**cfg):
            errors = check_production_secrets_and_modes(None)
            self.assertEqual([e.id for e in errors], ["nutriplatform.E002"])

    def test_boot_check_e003_field_encryption_keys(self):
        cfg = {
            **self.VALID_PROD_SETTINGS,
            "ENCRYPTION_PRIMARY_KEY": "c3Ryb25nLWZlcm5ldC1rZXktZm9yLXRlc3RpbmctMTIzNDU=",
            "FIELD_ENCRYPTION_KEYS": [],
        }
        with override_settings(**cfg):
            errors = check_production_secrets_and_modes(None)
            self.assertEqual([e.id for e in errors], ["nutriplatform.E003"])

    def test_boot_check_e004_stripe_keys(self):
        cfg = {**self.VALID_PROD_SETTINGS, "STRIPE_SECRET_KEY": "", "STRIPE_WEBHOOK_SECRET": ""}
        with override_settings(**cfg):
            errors = check_production_secrets_and_modes(None)
            self.assertEqual([e.id for e in errors], ["nutriplatform.E004"])

    def test_boot_check_e005_payments_mode_fake(self):
        cfg = {**self.VALID_PROD_SETTINGS, "PAYMENTS_MODE": "fake"}
        with override_settings(**cfg):
            errors = check_production_secrets_and_modes(None)
            self.assertEqual([e.id for e in errors], ["nutriplatform.E005"])

    def test_boot_check_w001_superuser_role_warning(self):
        with override_settings(DB_REQUIRE_RESTRICTED_ROLE=False, ALLOW_SUPERUSER_DB_ROLE=False):
            msgs = check_database_runtime_role(None, databases=["default"])
            self.assertEqual([m.id for m in msgs], ["nutriplatform.W001"])

    def test_boot_check_e006_superuser_role_error(self):
        with override_settings(DB_REQUIRE_RESTRICTED_ROLE=True, ALLOW_SUPERUSER_DB_ROLE=False):
            msgs = check_database_runtime_role(None, databases=["default"])
            self.assertEqual([m.id for m in msgs], ["nutriplatform.E006"])

    def test_boot_check_break_glass_downgrades_e006_to_w001_and_logs_critical(self):
        with override_settings(DB_REQUIRE_RESTRICTED_ROLE=True, ALLOW_SUPERUSER_DB_ROLE=True):
            with self.assertLogs("nutriplatform.checks", level="CRITICAL") as cm:
                msgs = check_database_runtime_role(None, databases=["default"])
            self.assertEqual([m.id for m in msgs], ["nutriplatform.W001"])
            self.assertTrue(any("BREAK-GLASS ACTIVE" in line for line in cm.output))

    def test_boot_check_restricted_role_passes_with_zero_warnings(self):
        with connection.cursor() as cursor:
            cursor.execute("SET ROLE nutriplatform_app;")
        try:
            with override_settings(DB_REQUIRE_RESTRICTED_ROLE=True, ALLOW_SUPERUSER_DB_ROLE=False):
                msgs = check_database_runtime_role(None, databases=["default"])
                self.assertEqual(msgs, [])
        finally:
            with connection.cursor() as cursor:
                cursor.execute("RESET ROLE;")


class SmallLeaksSanitizationTests(TestCase):
    """Item 5 & Item 6: Health and registration endpoints never leak raw exception strings; MultiFernet rotation works."""

    def test_redis_health_check_does_not_leak_exception_string(self):
        sensitive_exc = RuntimeError("Connection refused to redis://:SecretRedisPass999@10.0.1.9:6379/2")
        with patch.object(caches["ratelimit"], "set", side_effect=sensitive_exc):
            resp = self.client.get("/api/v1/health/redis/")
        self.assertEqual(resp.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(resp.data["status"], "error")
        self.assertEqual(resp.data["redis"], "unreachable")
        self.assertNotIn("SecretRedisPass999", str(resp.data))
        self.assertNotIn("10.0.1.9", str(resp.data))

    def test_nutritionist_registration_unexpected_exception_does_not_leak_raw_message(self):
        sensitive_exc = RuntimeError("Internal S3 bucket credential leak s3://secret-key-id")
        with patch("users.views.RegisterNutritionistSerializer.is_valid", side_effect=sensitive_exc):
            resp = self.client.post("/api/v1/auth/register/nutritionist/", data={})
        self.assertEqual(resp.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertNotIn("secret-key-id", str(resp.data))
        self.assertEqual(
            resp.data["message"],
            "An unexpected error occurred during registration.",
        )

    def test_multifernet_field_encryption_keys_rotation_decrypts_legacy_and_encrypts_with_primary(self):
        from cryptography.fernet import Fernet
        from utils.fields import EncryptedTextField

        old_key = Fernet.generate_key().decode("ascii")
        new_key = Fernet.generate_key().decode("ascii")
        field = EncryptedTextField()

        # 1. Encrypt with legacy ENCRYPTION_PRIMARY_KEY only (FIELD_ENCRYPTION_KEYS empty)
        with override_settings(FIELD_ENCRYPTION_KEYS=[], ENCRYPTION_PRIMARY_KEY=old_key, ENCRYPTION_FALLBACK_KEYS=""):
            legacy_ciphertext = field.get_prep_value("Sensitive Patient Medical History")

        # 2. Rotate: prepend new_key before old_key in FIELD_ENCRYPTION_KEYS
        with override_settings(
            FIELD_ENCRYPTION_KEYS=[new_key, old_key],
            ENCRYPTION_PRIMARY_KEY="",
            ENCRYPTION_FALLBACK_KEYS="",
        ):
            # Legacy ciphertext encrypted with ENCRYPTION_PRIMARY_KEY=old_key still decrypts cleanly
            self.assertEqual(
                field.from_db_value(legacy_ciphertext, None, None),
                "Sensitive Patient Medical History",
            )
            # New writes encrypt with primary (new_key)
            rotated_ciphertext = field.get_prep_value("Updated Medical Note")

        # 3. Verify new ciphertext decrypts with new_key alone AND with reversed order [old_key, new_key]
        with override_settings(FIELD_ENCRYPTION_KEYS=[], ENCRYPTION_PRIMARY_KEY=new_key, ENCRYPTION_FALLBACK_KEYS=""):
            self.assertEqual(
                field.from_db_value(rotated_ciphertext, None, None),
                "Updated Medical Note",
            )
        with override_settings(
            FIELD_ENCRYPTION_KEYS=[old_key, new_key],
            ENCRYPTION_PRIMARY_KEY="",
            ENCRYPTION_FALLBACK_KEYS="",
        ):
            self.assertEqual(
                field.from_db_value(rotated_ciphertext, None, None),
                "Updated Medical Note",
            )
            self.assertEqual(
                field.from_db_value(legacy_ciphertext, None, None),
                "Sensitive Patient Medical History",
            )

    def test_real_fastapi_ai_service_accepts_current_and_rotated_old_secret_and_rejects_wrong_secret(self):
        """
        Item 1 (Blocker): Run the real FastAPI app (TestClient) against the real header-building
        code (build_ai_service_headers in client/ai_processor.py) with no transport mocks:
        - current key (first in AI_SERVICE_SECRET_KEYS) accepted
        - rotated old key (second in AI_SERVICE_SECRET_KEYS on AI service, sent by backend) accepted
        - wrong key rejected with HTTP 401
        """
        import importlib.util
        import os
        from pathlib import Path
        from fastapi.testclient import TestClient
        from client.ai_processor import build_ai_service_headers

        repo_root = Path(settings.BASE_DIR).parent.parent
        app_py_path = repo_root / "ai-service" / "food_api" / "app.py"
        spec = importlib.util.spec_from_file_location("food_api_real_app", str(app_py_path))
        food_api_mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(food_api_mod)
        client = TestClient(food_api_mod.app)

        current_key = "current_rot_secret_key_0000000001"
        old_key = "previous_rot_secret_key_000000002"
        wrong_key = "wrong_untrusted_secret_key_000003"

        old_env_keys = os.environ.get("AI_SERVICE_SECRET_KEYS")
        old_env_key = os.environ.get("AI_SERVICE_SECRET_KEY")
        try:
            # Configure FastAPI AI service with dual keys: current_key (first) + old_key (second)
            os.environ["AI_SERVICE_SECRET_KEYS"] = f"{current_key},{old_key}"
            os.environ["AI_SERVICE_SECRET_KEY"] = current_key

            # 1. Backend configured with [current_key, old_key] -> sends first key (current_key) -> accepted (!= 401)
            with override_settings(
                AI_SERVICE_SECRET_KEYS=f"{current_key},{old_key}",
                AI_SERVICE_SECRET_KEY=current_key,
            ):
                headers_current = build_ai_service_headers()
                self.assertEqual(headers_current, {"X-Internal-Secret": current_key})
                resp_current = client.post(
                    "/segment",
                    headers=headers_current,
                    files={"file": ("probe.jpg", b"not-an-image", "image/jpeg")},
                )
                self.assertNotEqual(resp_current.status_code, 401)
                self.assertEqual(resp_current.status_code, 400)  # passed auth, reached decode_bounded

            # 2. Backend still sending rotated old_key while AI service has [current_key, old_key] -> accepted (!= 401)
            with override_settings(
                AI_SERVICE_SECRET_KEYS="",
                AI_SERVICE_SECRET_KEY=old_key,
            ):
                headers_old = build_ai_service_headers()
                self.assertEqual(headers_old, {"X-Internal-Secret": old_key})
                resp_old = client.post(
                    "/segment",
                    headers=headers_old,
                    files={"file": ("probe.jpg", b"not-an-image", "image/jpeg")},
                )
                self.assertNotEqual(resp_old.status_code, 401)
                self.assertEqual(resp_old.status_code, 400)  # passed auth, reached decode_bounded

            # 3. Backend sending wrong_key -> rejected with 401 Unauthorized
            with override_settings(
                AI_SERVICE_SECRET_KEYS="",
                AI_SERVICE_SECRET_KEY=wrong_key,
            ):
                headers_wrong = build_ai_service_headers()
                self.assertEqual(headers_wrong, {"X-Internal-Secret": wrong_key})
                resp_wrong = client.post(
                    "/segment",
                    headers=headers_wrong,
                    files={"file": ("probe.jpg", b"not-an-image", "image/jpeg")},
                )
                self.assertEqual(resp_wrong.status_code, 401)
        finally:
            if old_env_keys is None:
                os.environ.pop("AI_SERVICE_SECRET_KEYS", None)
            else:
                os.environ["AI_SERVICE_SECRET_KEYS"] = old_env_keys
            if old_env_key is None:
                os.environ.pop("AI_SERVICE_SECRET_KEY", None)
            else:
                os.environ["AI_SERVICE_SECRET_KEY"] = old_env_key


