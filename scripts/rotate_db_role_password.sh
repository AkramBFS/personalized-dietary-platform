#!/bin/sh
# =============================================================================
# Rotate the PostgreSQL password for the restricted 'nutriplatform_app' role
# Usage:
#   NEW_APP_DB_PASSWORD="<strong-random-password>" ./scripts/rotate_db_role_password.sh
# =============================================================================
set -eu

if [ -z "${NEW_APP_DB_PASSWORD:-}" ]; then
    echo "ERROR: NEW_APP_DB_PASSWORD environment variable must be set." >&2
    exit 1
fi

PGUSER="${POSTGRES_USER:-postgres}"
PGDATABASE="${POSTGRES_DB:-nutriplatform_db}"
PGHOST="${DB_HOST:-localhost}"
PGPORT="${DB_PORT:-5432}"

psql -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d "$PGDATABASE" \
    -v new_password="$NEW_APP_DB_PASSWORD" \
    -f "$(dirname "$0")/rotate_db_role_password.sql"
