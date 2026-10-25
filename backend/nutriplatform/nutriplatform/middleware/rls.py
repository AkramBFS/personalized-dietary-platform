import logging
from django.conf import settings
from django.db import connection, transaction
from rest_framework_simplejwt.authentication import JWTAuthentication

logger = logging.getLogger(__name__)


def set_rls_context(user=None, is_system_worker: bool = False, is_staff: bool = False):
    """
    Sets transaction-local PostgreSQL variables (is_local=true) for Row-Level Security:
    - app.current_user_id: string of user ID (or empty if unauthenticated)
    - app.is_staff: 'true' if user is staff/admin/superuser or explicit admin context, else 'false'
    - app.is_system_worker: 'true' if execution context is background worker, else 'false'
    Bypasses gracefully on non-PostgreSQL databases (e.g. SQLite test runners).
    """
    if connection.vendor != 'postgresql':
        return

    with connection.cursor() as cursor:
        if is_system_worker:
            cursor.execute(
                "SELECT set_config('app.current_user_id', '', true), "
                "set_config('app.is_staff', 'false', true), "
                "set_config('app.is_system_worker', 'true', true);"
            )
        elif is_staff:
            uid = str(user.id) if (user and getattr(user, 'id', None)) else ''
            cursor.execute(
                "SELECT set_config('app.current_user_id', %s, true), "
                "set_config('app.is_staff', 'true', true), "
                "set_config('app.is_system_worker', 'false', true);",
                [uid],
            )
        elif user and getattr(user, 'is_authenticated', False):
            user_id = str(user.id)
            staff_flag = 'true' if (
                getattr(user, 'is_staff', False)
                or getattr(user, 'is_superuser', False)
                or getattr(user, 'role', '') in ('admin', 'high_admin')
            ) else 'false'
            cursor.execute(
                "SELECT set_config('app.current_user_id', %s, true), "
                "set_config('app.is_staff', %s, true), "
                "set_config('app.is_system_worker', 'false', true);",
                [user_id, staff_flag],
            )
        else:
            cursor.execute(
                "SELECT set_config('app.current_user_id', '', true), "
                "set_config('app.is_staff', 'false', true), "
                "set_config('app.is_system_worker', 'false', true);"
            )


def clear_rls_context():
    """
    Clears transaction-local PostgreSQL RLS variables (is_local=true) to prevent leakage.
    """
    if connection.vendor != 'postgresql':
        return

    try:
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT set_config('app.current_user_id', '', true), "
                "set_config('app.is_staff', 'false', true), "
                "set_config('app.is_system_worker', 'false', true);"
            )
    except Exception as e:
        logger.warning(f"[RLS] Failed to clear RLS context ({e}); closing connection to prevent credential leakage.")
        connection.close()


class RLSMiddleware:
    """
    Django middleware that sets RLS context for authenticated requests (e.g., session auth)
    and ensures cleanup at the end of the request-response lifecycle.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if connection.vendor == 'postgresql':
            with transaction.atomic():
                try:
                    if getattr(settings, 'TESTING', False):
                        user = getattr(request, '_force_auth_user', None) or getattr(request, 'user', None)
                    else:
                        user = getattr(request, 'user', None)
                    set_rls_context(user)
                    response = self.get_response(request)
                    return response
                finally:
                    clear_rls_context()
        else:
            return self.get_response(request)


class RLSJWTAuthentication(JWTAuthentication):
    """
    Custom DRF JWT Authentication that sets PostgreSQL RLS context immediately upon authenticating a user.
    """
    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            user, token = result
            set_rls_context(user)
        return result
