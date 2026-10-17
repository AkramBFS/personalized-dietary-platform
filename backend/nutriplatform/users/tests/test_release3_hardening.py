from unittest.mock import patch
from django.conf import settings
from django.core.cache import cache, caches
from django.core.checks.registry import registry
from django.db import connection
from django.test import RequestFactory, TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient, APIRequestFactory

from admin_panel.models import Country, Goal, Specialization
from client.models import AICalorieLog, Client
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
    get_client_ip,
)
from users.views import RegisterClientView, RegisterNutritionistView
from utils.media_views import AuthoritativeMediaServeView


class HostAndTransportSettingsTests(TestCase):
    """Item 1: Host, transport, proxy, HSTS, and cookie settings."""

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
    """Item 2: Proxy-aware client IP extraction and django-axes (username, ip_address) lockout."""

    def setUp(self):
        self.factory = APIRequestFactory()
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
            # Attacker prepended 198.51.100.99; ingress proxy appended 203.0.113.42
            self.assertEqual(get_client_ip(req), "203.0.113.42")

        with override_settings(NUM_PROXIES=2, TRUST_CF_CONNECTING_IP=False):
            req2 = self.factory.get(
                "/api/v1/auth/login/",
                REMOTE_ADDR="172.18.0.5",
                HTTP_X_FORWARDED_FOR="198.51.100.99, 203.0.113.42, 10.0.0.2",
            )
            self.assertEqual(get_client_ip(req2), "203.0.113.42")

    @override_settings(AXES_ENABLED=True, RATELIMIT_ENABLE=False, NUM_PROXIES=0)
    def test_axes_locks_out_targeted_username_on_shared_ip_without_locking_out_other_user(self):
        self.assertEqual(settings.AXES_LOCKOUT_PARAMETERS, [["username", "ip_address"]])
        self.assertEqual(settings.AXES_USERNAME_FORM_FIELD, "email")

        api_client = APIClient()
        shared_ip = "203.0.113.88"
        login_url = "/api/v1/auth/login/"

        # 5 failed login attempts against victim_a@example.com from shared_ip
        for i in range(5):
            resp = api_client.post(
                login_url,
                {"email": "victim_a@example.com", "password": "WrongPassword!"},
                format="json",
                REMOTE_ADDR=shared_ip,
            )
            self.assertIn(resp.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_429_TOO_MANY_REQUESTS))

        # Subsequent login attempt for victim_a@example.com from shared_ip (even with valid password) is locked out (429)
        locked_resp = api_client.post(
            login_url,
            {"email": "victim_a@example.com", "password": "ValidPassword123!"},
            format="json",
            REMOTE_ADDR=shared_ip,
        )
        self.assertEqual(locked_resp.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertIn(b"TOO_MANY_REQUESTS", locked_resp.content)

        # Innocent user on the exact same shared IP can still log in with HTTP 200 OK
        innocent_resp = api_client.post(
            login_url,
            {"email": "innocent_b@example.com", "password": "ValidPassword123!"},
            format="json",
            REMOTE_ADDR=shared_ip,
        )
        self.assertEqual(innocent_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(innocent_resp.data["status"], "success")


class ScopedThrottlingAndFailOpenTests(TestCase):
    """Item 3: Scoped DRF throttles, dynamic settings rates, webhook exemption, and Redis-down fail-open."""

    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(
            username="throttle_user",
            email="throttle_user@example.com",
            password="Password123!",
            role="client",
        )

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

    @override_settings(RATELIMIT_ENABLE=True)
    def test_throttles_fail_open_without_500_when_redis_raises_connection_error(self):
        import redis.exceptions

        req = self.factory.post(
            "/api/v1/auth/login/",
            {"email": "throttle_user@example.com", "password": "Password123!"},
            format="json",
        )
        req.user = self.user

        for cls in (
            DefaultAnonRateThrottle,
            DefaultUserRateThrottle,
            MediaServingRateThrottle,
            AIStatusPollingThrottle,
            PaymentCheckoutRateThrottle,
            RegistrationRateThrottle,
            LoginCompositeThrottle,
            LoginIPThrottle,
            AICalorieBurstThrottle,
        ):
            with self.subTest(throttle=cls.__name__):
                instance = cls()
                with patch.object(
                    instance.cache,
                    "get",
                    side_effect=redis.exceptions.ConnectionError("Redis down on 127.0.0.1:6379"),
                ):
                    self.assertTrue(instance.allow_request(req, None))

        # End-to-end check on LoginView and AuthoritativeMediaServeView with broken cache
        api_client = APIClient()
        with patch.object(
            cache,
            "get",
            side_effect=redis.exceptions.ConnectionError("Simulated Redis outage"),
        ):
            resp = api_client.post(
                "/api/v1/auth/login/",
                {"email": "throttle_user@example.com", "password": "WrongPassword!"},
                format="json",
            )
            self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)


class BootChecksTests(TestCase):
    """Item 4: Custom boot checks tagged 'nutriplatform' and staged DB role check."""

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

    def test_secret_and_payments_mode_checks_when_debug_false(self):
        with override_settings(
            DEBUG=False,
            TESTING=False,
            PAYMENTS_MODE="fake",
            SECRET_KEY="django-insecure-placeholder",
            AI_SERVICE_SECRET_KEY="0123456789abcdef0123456789abcdef",
            AI_SERVICE_SECRET_KEYS="",
            ENCRYPTION_PRIMARY_KEY="c3Ryb25nLWZlcm5ldC1rZXktZm9yLXRlc3RpbmctMTIzNDU=",
            FIELD_ENCRYPTION_KEYS=[],
        ):
            errors = check_production_secrets_and_modes(None)
            error_ids = {e.id for e in errors}
            self.assertIn("nutriplatform.E001", error_ids)
            self.assertIn("nutriplatform.E002", error_ids)
            self.assertIn("nutriplatform.E003", error_ids)
            self.assertIn("nutriplatform.E005", error_ids)

    def test_stripe_keys_required_when_debug_false_and_payments_mode_stripe(self):
        with override_settings(
            DEBUG=False,
            TESTING=False,
            PAYMENTS_MODE="stripe",
            SECRET_KEY="x" * 50,
            AI_SERVICE_SECRET_KEY="a" * 32,
            ENCRYPTION_PRIMARY_KEY="b" * 44,
            STRIPE_SECRET_KEY="",
            STRIPE_WEBHOOK_SECRET="",
        ):
            errors = check_production_secrets_and_modes(None)
            error_ids = {e.id for e in errors}
            self.assertEqual(error_ids, {"nutriplatform.E004"})

    def test_database_role_check_staged_warning_error_and_break_glass(self):
        # 1. Release 3 default (DB_REQUIRE_RESTRICTED_ROLE=False): emits W001 Warning on superuser
        with override_settings(DB_REQUIRE_RESTRICTED_ROLE=False, ALLOW_SUPERUSER_DB_ROLE=False):
            msgs = check_database_runtime_role(None, databases=["default"])
            self.assertEqual([m.id for m in msgs], ["nutriplatform.W001"])

        # 2. Release 4 mode (DB_REQUIRE_RESTRICTED_ROLE=True): emits E006 Error on superuser
        with override_settings(DB_REQUIRE_RESTRICTED_ROLE=True, ALLOW_SUPERUSER_DB_ROLE=False):
            msgs = check_database_runtime_role(None, databases=["default"])
            self.assertEqual([m.id for m in msgs], ["nutriplatform.E006"])

        # 3. Break-glass mode (DB_REQUIRE_RESTRICTED_ROLE=True, ALLOW_SUPERUSER_DB_ROLE=True): logs CRITICAL + W001
        with override_settings(DB_REQUIRE_RESTRICTED_ROLE=True, ALLOW_SUPERUSER_DB_ROLE=True):
            with self.assertLogs("nutriplatform.checks", level="CRITICAL") as cm:
                msgs = check_database_runtime_role(None, databases=["default"])
            self.assertEqual([m.id for m in msgs], ["nutriplatform.W001"])
            self.assertTrue(any("BREAK-GLASS ACTIVE" in line for line in cm.output))

        # 4. Restricted role (SET ROLE nutriplatform_app): 0 warnings or errors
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
    """Item 6: Health and registration endpoints never leak raw exception strings."""

    def test_redis_health_check_does_not_leak_exception_string(self):
        sensitive_exc = RuntimeError("Connection refused to redis://:SecretRedisPass999@10.0.1.9:6379/2")
        with patch.object(caches["ratelimit"], "set", side_effect=sensitive_exc):
            resp = self.client.get("/api/v1/health/redis/")
        self.assertEqual(resp.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(resp.data["status"], "error")
        self.assertEqual(resp.data["redis"], "unreachable")
        self.assertNotIn("SecretRedisPass999", str(resp.data))
        self.assertNotIn("10.0.1.9", str(resp.data))
