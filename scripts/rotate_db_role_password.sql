-- =============================================================================
-- NutriPlatform: Idempotent Password Rotation for Restricted Runtime DB Role
-- =============================================================================
-- Usage (reads NEW_APP_DB_PASSWORD from environment inside psql; never pass
-- passwords via command-line -v arguments where they appear in ps / /proc):
--   NEW_APP_DB_PASSWORD='<strong-random-password>' psql -U postgres -d nutriplatform_db -f scripts/rotate_db_role_password.sql
--
-- Purpose:
--   Rotates the password of the unprivileged 'nutriplatform_app' role away from
--   the bootstrap literal in client/migrations/0006_force_row_level_security.py
--   (which is present in git history, so rotation is mandatory before any shared
--   deployment) without editing applied migrations, while re-asserting
--   NOBYPASSRLS / NOSUPERUSER.
-- =============================================================================

\set ON_ERROR_STOP on
\getenv new_password NEW_APP_DB_PASSWORD

\if :{?new_password}
\else
    \warn 'ERROR: NEW_APP_DB_PASSWORD environment variable is not set.'
    \quit 1
\endif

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
