#!/bin/sh
# =============================================================================
# Rotate the PostgreSQL password for the restricted 'nutriplatform_app' role.
# Reads the password from the NEW_APP_DB_PASSWORD environment variable or stdin
# so that the secret is NEVER passed on the command line (invisible in ps).
#
# Note: The bootstrap password in client/migrations/0006_force_row_level_security.py
# is in git history; rotating it is required before any shared deployment.
#
# Usage:
#   export NEW_APP_DB_PASSWORD="<strong-random-password>"
#   ./scripts/rotate_db_role_password.sh
# Or via stdin:
#   printf '%s\n' "<strong-random-password>" | ./scripts/rotate_db_role_password.sh
# =============================================================================
set -eu

if [ -z "${NEW_APP_DB_PASSWORD:-}" ]; then
    if [ ! -t 0 ]; then
        IFS= read -r NEW_APP_DB_PASSWORD
        export NEW_APP_DB_PASSWORD
    fi
fi

if [ -z "${NEW_APP_DB_PASSWORD:-}" ]; then
    echo "ERROR: Provide NEW_APP_DB_PASSWORD via environment variable or stdin." >&2
    exit 1
fi

export NEW_APP_DB_PASSWORD

PGUSER="${POSTGRES_USER:-postgres}"
PGDATABASE="${DB_NAME:-${POSTGRES_DB:-nutriplatform_db}}"
PGHOST="${DB_HOST:-localhost}"
PGPORT="${DB_PORT:-5432}"

psql -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d "$PGDATABASE" \
    -f "$(dirname "$0")/rotate_db_role_password.sql"

# Verify new credentials by connecting as nutriplatform_app
echo "Verifying connection as nutriplatform_app..."
PGPASSWORD="$NEW_APP_DB_PASSWORD" psql -U nutriplatform_app -h "$PGHOST" -p "$PGPORT" -d "$PGDATABASE" \
    -c "SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;"
echo "Password rotation and verification successful."
