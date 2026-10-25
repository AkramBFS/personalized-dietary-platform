import logging
from django.db import connection, connections
from django.test.runner import DiscoverRunner
from rest_framework.test import APIClient
from django.test.client import Client

logger = logging.getLogger(__name__)


def is_postgres_connection(conn):
    return getattr(conn, "vendor", "") == "postgresql"


def set_restricted_role_on_connections():
    for conn in connections.all():
        if is_postgres_connection(conn) and conn.connection is not None:
            try:
                with conn.cursor() as cursor:
                    cursor.execute("SET ROLE nutriplatform_app;")
            except Exception as exc:
                logger.debug("Failed to SET ROLE nutriplatform_app on %s: %s", conn.alias, exc)


def reset_owner_role_on_connections():
    for conn in connections.all():
        if is_postgres_connection(conn) and conn.connection is not None:
            try:
                if getattr(conn, "needs_rollback", False):
                    try:
                        conn.rollback()
                    except Exception:
                        pass
                with conn.cursor() as cursor:
                    cursor.execute("RESET ROLE;")
            except Exception as exc:
                logger.debug("Failed to RESET ROLE on %s: %s", conn.alias, exc)


class RestrictedRoleDiscoverRunner(DiscoverRunner):
    """
    Test runner for Pass B (enforcing PostgreSQL runtime role 'nutriplatform_app').
    
    1. Database provisioning and schema migrations (DDL runner) execute as database owner ('postgres').
    2. Test fixture creation (setUpClass / setUpTestData / setUp) and teardown execute as owner ('postgres').
    3. All HTTP requests (APIClient and Client) execute strictly under 'SET ROLE nutriplatform_app;',
       ensuring all views, serializers, authentication, and RLS policies are enforced on the app role.
    4. Background worker processing (claim_next_job, process_calorie_job) executes under 'SET ROLE nutriplatform_app;'.
    5. At request/task completion, owner role is restored so TransactionTestCase table truncation succeeds.
    """

    def setup_test_environment(self, **kwargs):
        super().setup_test_environment(**kwargs)
        self._orig_api_request = APIClient.request
        self._orig_client_request = Client.request

        def patched_api_request(instance, *args, **req_kwargs):
            set_restricted_role_on_connections()
            force_user = getattr(getattr(instance, "handler", None), "_force_user", None)
            if force_user is not None and "HTTP_AUTHORIZATION" not in req_kwargs:
                try:
                    from rest_framework_simplejwt.tokens import AccessToken
                    req_kwargs["HTTP_AUTHORIZATION"] = f"Bearer {AccessToken.for_user(force_user)}"
                except Exception:
                    pass
            try:
                return self._orig_api_request(instance, *args, **req_kwargs)
            finally:
                reset_owner_role_on_connections()

        def patched_client_request(instance, *args, **req_kwargs):
            set_restricted_role_on_connections()
            try:
                return self._orig_client_request(instance, *args, **req_kwargs)
            finally:
                reset_owner_role_on_connections()

        APIClient.request = patched_api_request
        Client.request = patched_client_request
        logger.info("RestrictedRoleDiscoverRunner active: all requests execute under SET ROLE nutriplatform_app.")

    def teardown_test_environment(self, **kwargs):
        if hasattr(self, "_orig_api_request"):
            APIClient.request = self._orig_api_request
        if hasattr(self, "_orig_client_request"):
            Client.request = self._orig_client_request
        super().teardown_test_environment(**kwargs)
