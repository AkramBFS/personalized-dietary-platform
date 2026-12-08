import logging
from django.conf import settings
from django.http import JsonResponse
from rest_framework.throttling import AnonRateThrottle, SimpleRateThrottle, UserRateThrottle

logger = logging.getLogger(__name__)


def get_client_ip(request):
    """
    Extracts the client's IP address respecting settings.NUM_PROXIES.
    - When NUM_PROXIES <= 0 (no trusted ingress proxy), ignores X-Forwarded-For / CF-Connecting-IP
      to prevent header spoofing and uses REMOTE_ADDR.
    - When NUM_PROXIES > 0, selects the hop N positions from the right of X-Forwarded-For
      (or CF-Connecting-IP when TRUST_CF_CONNECTING_IP is enabled).
    """
    if not request:
        return '127.0.0.1'

    remote_addr = (request.META.get('REMOTE_ADDR') or '127.0.0.1').strip()
    num_proxies = getattr(settings, 'NUM_PROXIES', None)
    if num_proxies is None:
        num_proxies = settings.REST_FRAMEWORK.get('NUM_PROXIES', 0)

    try:
        num_proxies = int(num_proxies or 0)
    except (TypeError, ValueError):
        num_proxies = 0

    if num_proxies <= 0:
        return remote_addr

    if getattr(settings, 'TRUST_CF_CONNECTING_IP', False):
        cf_ip = request.META.get('HTTP_CF_CONNECTING_IP')
        if cf_ip and cf_ip.strip():
            return cf_ip.strip()

    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        hops = [hop.strip() for hop in x_forwarded_for.split(',') if hop.strip()]
        if len(hops) >= num_proxies:
            return hops[len(hops) - num_proxies]

    return remote_addr


def _extract_normalized_email(request, credentials=None) -> str:
    """
    Extracts and normalizes (strip + lowercase) the login email from credentials or request.
    Ensures case/whitespace variations hit the same axes and composite throttle buckets.
    """
    if isinstance(credentials, dict):
        raw = credentials.get('email') or credentials.get('username')
        if raw:
            return str(raw).strip().lower()

    if not request:
        return ''

    data = getattr(request, 'data', None)
    if isinstance(data, dict) and data.get('email'):
        return str(data['email']).strip().lower()
    if hasattr(request, 'POST') and request.POST.get('email'):
        return str(request.POST['email']).strip().lower()

    try:
        import json
        body_bytes = getattr(request, 'body', b'')
        if body_bytes:
            parsed = json.loads(body_bytes.decode('utf-8'))
            if isinstance(parsed, dict) and parsed.get('email'):
                return str(parsed['email']).strip().lower()
    except Exception:
        pass

    return ''


def get_axes_username(request, credentials=None):
    """
    AXES_USERNAME_CALLABLE normalizing the email (strip + lowercase) before lockout evaluation.
    """
    email = _extract_normalized_email(request, credentials)
    return email or None


def axes_lockout_response(request, credentials=None):
    """
    Standardized JSON 429 lockout response for django-axes brute-force protection.
    """
    return JsonResponse({
        "status": "error",
        "error_code": "TOO_MANY_REQUESTS",
        "message": "Too many failed login attempts. Account temporarily locked. Please try again in 30 minutes.",
    }, status=429)


class FailOpenThrottleMixin:
    """
    Ensures DRF throttles read their rate dynamically from settings on every check,
    use the proxy-hardened get_client_ip() for anonymous IP identification,
    and fail open (returning True) if the underlying cache backend raises an exception.
    """
    setting_name = None

    def get_ident(self, request):
        return get_client_ip(request)

    def get_rate(self):
        if self.setting_name:
            val = getattr(settings, self.setting_name, None)
            if val is not None:
                return f"{val}/minute" if isinstance(val, int) else str(val)
        rates = getattr(settings, 'REST_FRAMEWORK', {}).get('DEFAULT_THROTTLE_RATES', {})
        if self.scope and self.scope in rates:
            return rates[self.scope]
        return super().get_rate()

    def allow_request(self, request, view):
        if not getattr(settings, 'RATELIMIT_ENABLE', True):
            return True
        self.rate = self.get_rate()
        if not self.rate:
            return True
        self.num_requests, self.duration = self.parse_rate(self.rate)
        try:
            return super().allow_request(request, view)
        except Exception as exc:
            logger.warning("Throttle %s failed open due to cache error: %s", self.scope, exc)
            return True


class DefaultAnonRateThrottle(FailOpenThrottleMixin, AnonRateThrottle):
    scope = 'anon'
    setting_name = 'THROTTLE_RATE_ANON'


class DefaultUserRateThrottle(FailOpenThrottleMixin, UserRateThrottle):
    scope = 'user'
    setting_name = 'THROTTLE_RATE_USER'


class MediaServingRateThrottle(FailOpenThrottleMixin, SimpleRateThrottle):
    """
    Dedicated throttle scope ('media_serving') for AuthoritativeMediaServeView.
    Keys by user PK when authenticated, else by proxy-aware client IP.
    """
    scope = 'media_serving'
    setting_name = 'THROTTLE_RATE_MEDIA_SERVING'

    def get_cache_key(self, request, view):
        if request.user and request.user.is_authenticated:
            ident = f"user_{request.user.pk}"
        else:
            ident = self.get_ident(request)
        return self.cache_format % {
            'scope': self.scope,
            'ident': ident,
        }


class AIStatusPollingThrottle(FailOpenThrottleMixin, UserRateThrottle):
    """
    Dedicated throttle scope ('ai_status_poll') for server-directed 1.5s-5s AI status polling.
    """
    scope = 'ai_status_poll'
    setting_name = 'THROTTLE_RATE_AI_STATUS_POLL'


class PaymentCheckoutRateThrottle(FailOpenThrottleMixin, UserRateThrottle):
    """
    Dedicated per-user throttle scope ('payment_checkout') for checkout create and confirm.
    """
    scope = 'payment_checkout'
    setting_name = 'THROTTLE_RATE_PAYMENT_CHECKOUT'


class RegistrationRateThrottle(FailOpenThrottleMixin, AnonRateThrottle):
    """
    Dedicated per-IP throttle scope ('registration') for client and nutritionist registration.
    """
    scope = 'registration'
    setting_name = 'THROTTLE_RATE_REGISTRATION'


class LoginCompositeThrottle(FailOpenThrottleMixin, SimpleRateThrottle):
    """
    Limits authentication attempts to 5 per minute per composite (IP + Email).
    """
    scope = 'login_composite'
    setting_name = 'THROTTLE_RATE_LOGIN_COMPOSITE'

    def get_cache_key(self, request, view):
        if request.method.upper() != 'POST':
            return None

        ip = get_client_ip(request)
        email = _extract_normalized_email(request)
        ident = f"{ip}_{email}" if email else ip
        return self.cache_format % {
            'scope': self.scope,
            'ident': ident,
        }


class LoginIPThrottle(FailOpenThrottleMixin, SimpleRateThrottle):
    """
    Limits all authentication attempts to 20 per hour per IP.
    """
    scope = 'login_ip'
    setting_name = 'THROTTLE_RATE_LOGIN_IP'

    def get_cache_key(self, request, view):
        if request.method.upper() != 'POST':
            return None

        ip = get_client_ip(request)
        return self.cache_format % {
            'scope': self.scope,
            'ident': ip,
        }

