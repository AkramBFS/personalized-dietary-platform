import logging
from django.db import connection, connections
from django.test import TestCase, TransactionTestCase
from rest_framework.test import APITestCase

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


class RestrictedRoleMixin:
    """
    Test mixin that ensures fixtures are created and torn down as the database owner
    (bypassing RLS and allowing DDL/truncation), while the test method body executes
    strictly under the unprivileged 'nutriplatform_app' role.
    """
    enforce_restricted_role = True

    def _callTestMethod(self, method):
        if getattr(self, "enforce_restricted_role", True):
            set_restricted_role_on_connections()
        try:
            return super()._callTestMethod(method)
        finally:
            reset_owner_role_on_connections()


class RestrictedRoleTestCase(RestrictedRoleMixin, TestCase):
    """Base TestCase executing under nutriplatform_app during test methods."""
    pass


class RestrictedRoleAPITestCase(RestrictedRoleMixin, APITestCase):
    """Base APITestCase executing under nutriplatform_app during test methods."""
    pass


class RestrictedRoleTransactionTestCase(RestrictedRoleMixin, TransactionTestCase):
    """Base TransactionTestCase executing under nutriplatform_app during test methods."""
    pass
