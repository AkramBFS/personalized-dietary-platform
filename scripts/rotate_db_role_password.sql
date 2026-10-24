-- =============================================================================
-- NutriPlatform: Idempotent Password Rotation for Restricted Runtime DB Role
-- =============================================================================
-- Usage (via psql variable):
--   psql -U postgres -d nutriplatform_db -v new_password='YOUR_STRONG_RANDOM_PASSWORD' -f scripts/rotate_db_role_password.sql
--
-- Purpose:
--   Rotates the password of the unprivileged 'nutriplatform_app' role away from
--   the bootstrap literal in client/migrations/0006_force_row_level_security.py
--   without editing applied migrations, while re-asserting NOBYPASSRLS / NOSUPERUSER.
-- =============================================================================

\set ON_ERROR_STOP on

ALTER ROLE nutriplatform_app
    WITH LOGIN
         NOSUPERUSER
         NOBYPASSRLS
         NOCREATEDB
         NOCREATEROLE
         PASSWORD :'new_password';

SELECT rolname, rolsuper, rolbypassrls, rolcanlogin
  FROM pg_catalog.pg_roles
 WHERE rolname = 'nutriplatform_app';
