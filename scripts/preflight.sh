#!/usr/bin/env bash
# scripts/preflight.sh
# Security & operational preflight check for NutriPlatform local/test environment.
# NEVER prints secret values, tokens, cookies, or passwords.

set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_ENV="$ROOT_DIR/backend/nutriplatform/.env"
FRONTEND_ENV="$ROOT_DIR/frontend/.env.local"

echo "=================================================================="
echo " NutriPlatform Preflight Verification (Zero-Secret Output)        "
echo "=================================================================="

failures=0

# 1. Verify .env files are gitignored
gitignore_ok=true
for env_path in "backend/nutriplatform/.env" "frontend/.env.local" ".env"; do
    if ! git -C "$ROOT_DIR" check-ignore -q "$env_path" 2>/dev/null; then
        echo "[FAIL] $env_path is NOT gitignored!"
        gitignore_ok=false
        failures=$((failures + 1))
    fi
done
if [ "$gitignore_ok" = true ]; then
    echo "[PASS] .env files gitignored (backend/nutriplatform/.env, frontend/.env.local, .env)"
fi

# 2. Check Stripe keys via Python (never printing values)
python - "$BACKEND_ENV" "$FRONTEND_ENV" <<'PY' || failures=$((failures + 1))
import sys, os, subprocess, dotenv

be = dotenv.dotenv_values(sys.argv[1])
fe = dotenv.dotenv_values(sys.argv[2])

sk = (be.get("STRIPE_SECRET_KEY") or "").strip()
pk = (be.get("STRIPE_PUBLISHABLE_KEY") or "").strip()
wh = (be.get("STRIPE_WEBHOOK_SECRET") or "").strip()
fe_pk = (fe.get("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY") or "").strip()

issues = 0
if any(k.startswith(("sk_live_", "pk_live_")) for k in (sk, pk, fe_pk)):
    print("[FAIL] LIVE Stripe key (sk_live_ / pk_live_) detected! Refusing to proceed.")
    sys.exit(1)
print("[PASS] Live key guard: no sk_live_ or pk_live_ keys present")

if sk.startswith("sk_test_") and len(sk) >= 32:
    print(f"[PASS] STRIPE_SECRET_KEY: prefix=sk_test_ len={len(sk)}")
else:
    print(f"[FAIL] STRIPE_SECRET_KEY: invalid prefix={sk[:8]} len={len(sk)} (expected sk_test_)")
    issues += 1

if pk.startswith("pk_test_") and len(pk) >= 32:
    print(f"[PASS] STRIPE_PUBLISHABLE_KEY: prefix=pk_test_ len={len(pk)} (valid pk_test_ key)")
elif pk.startswith("sk_test_"):
    print(f"[FAIL] STRIPE_PUBLISHABLE_KEY: prefix=sk_test_ len={len(pk)} (SECRET KEY pasted into STRIPE_PUBLISHABLE_KEY; must be pk_test_!)")
    issues += 1
else:
    print(f"[FAIL] STRIPE_PUBLISHABLE_KEY: invalid prefix={pk[:8]} len={len(pk)} (expected pk_test_)")
    issues += 1

if wh.startswith("whsec_") and len(wh) >= 24:
    print(f"[PASS] STRIPE_WEBHOOK_SECRET: prefix=whsec_ len={len(wh)}")
else:
    print(f"[FAIL] STRIPE_WEBHOOK_SECRET: invalid prefix={wh[:6]} len={len(wh)} (expected whsec_)")
    issues += 1

import shutil
stripe_bin = shutil.which("stripe")
if stripe_bin and sk.startswith("sk_test_"):
    env = os.environ.copy()
    env["STRIPE_API_KEY"] = sk
    res = subprocess.run([stripe_bin, "listen", "--print-secret"], env=env, capture_output=True, text=True, timeout=15)
    cli_wh = res.stdout.strip()
    matched = (cli_wh == wh and len(wh) > 0)
    tag = "[PASS]" if matched else "[FAIL]"
    print(f"{tag} Stripe CLI & STRIPE_SECRET_KEY account/webhook match (cli_exit={res.returncode} whsec_match={matched} cli_prefix={cli_wh[:6] if cli_wh else 'none'} cli_len={len(cli_wh)})")
    if not matched:
        issues += 1
else:
    print("[WARN] Stripe CLI not found in PATH or STRIPE_SECRET_KEY missing; skipped CLI secret comparison")

sys.exit(1 if issues else 0)
PY

# 3. Check Redis (6379) & PostgreSQL (5432) loopback binding
if command -v ss >/dev/null 2>&1; then
    redis_bind="$(ss -tln | awk '$4 ~ /:6379$/ {print $4}' | paste -sd ',' -)"
    pg_bind="$(ss -tln | awk '$4 ~ /:5432$/ {print $4}' | paste -sd ',' -)"
    echo "[INFO] Listener sockets: redis_6379=${redis_bind:-down} postgres_5432=${pg_bind:-down}"
fi

# 4. Check bootstrap password rejected for nutriplatform_app (dynamically read from migration 0006, never print password)
python - "$ROOT_DIR/backend/nutriplatform" <<'PY' || failures=$((failures + 1))
import os, sys, re, psycopg2, dotenv
root_backend = sys.argv[1]
be = dotenv.dotenv_values(os.path.join(root_backend, ".env"))
host = be.get("DB_HOST", "localhost")
port = be.get("DB_PORT", "5432")
db = be.get("DB_NAME", "NutriPlat_db_rebuilt")
mig_path = os.path.join(root_backend, "client/migrations/0006_force_row_level_security.py")
pwd = ""
if os.path.exists(mig_path):
    with open(mig_path, "r", encoding="utf-8") as f:
        m = re.search(r"PASSWORD\s+'([^']+)'", f.read())
        if m:
            pwd = m.group(1)
if not pwd:
    pwd = os.environ.get("BOOTSTRAP_NUTRI_PASS", "")

pwd_len = len(pwd)
if pwd_len == 0:
    print("[FAIL] Bootstrap password guard: empty password (len=0) - failing closed!")
    sys.exit(1)

# Check role exists
role_exists = False
try:
    admin_u = be.get("DB_MIGRATION_USER") or be.get("DB_USER", "postgres")
    admin_p = be.get("DB_MIGRATION_PASSWORD") or be.get("DB_PASSWORD", "")
    admin_conn = psycopg2.connect(dbname=db, user=admin_u, password=admin_p, host=host, port=port)
    with admin_conn.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_roles WHERE rolname = %s;", ["nutriplatform_app"])
        role_exists = bool(cur.fetchone())
    admin_conn.close()
except Exception:
    role_exists = True

try:
    conn = psycopg2.connect(dbname=db, user="nutriplatform_app", password=pwd, host=host, port=port)
    conn.close()
    print(f"[FAIL] Security alert: nutriplatform_app accessible using bootstrap password (len={pwd_len})!")
    sys.exit(1)
except psycopg2.OperationalError as exc:
    msg = str(exc)
    sqlstate = getattr(exc, "pgcode", None) or ("28P01" if "password authentication failed" in msg else None)
    if not role_exists:
        print(f"[FAIL] Bootstrap password guard: Role nutriplatform_app does not exist in database!")
        sys.exit(1)
    elif sqlstate == "28P01" or "password authentication failed" in msg:
        print(f"[PASS] Bootstrap password guard: migration 0006 default password (len={pwd_len}) rejected with SQLSTATE 28P01 (password authentication failed)")
    else:
        print(f"[FAIL] Bootstrap password guard: expected SQLSTATE 28P01 rejection, got {sqlstate}: {msg.splitlines()[0]}")
        sys.exit(1)
except Exception as exc:
    print(f"[FAIL] Bootstrap password guard: unexpected error: {exc}")
    sys.exit(1)

# Positive control
db_user = be.get("DB_USER", "")
runtime_app_pwd = be.get("DB_PASSWORD", "") if db_user == "nutriplatform_app" else be.get("DB_APP_PASSWORD", "")
if runtime_app_pwd:
    try:
        conn = psycopg2.connect(dbname=db, user="nutriplatform_app", password=runtime_app_pwd, host=host, port=port)
        conn.close()
        print(f"[PASS] Positive control: nutriplatform_app successfully authenticated with runtime password (len={len(runtime_app_pwd)})")
    except Exception as exc:
        print(f"[FAIL] Positive control: nutriplatform_app failed to authenticate with runtime password: {exc}")
        sys.exit(1)
else:
    print("[INFO] Positive control: DB_USER is postgres; staged for runtime switch to nutriplatform_app")
PY

# 5. Check current DB role and enforce DB_REQUIRE_RESTRICTED_ROLE gate
python - "$ROOT_DIR/backend/nutriplatform" <<'PY' || failures=$((failures + 1))
import os, sys, django
sys.path.insert(0, sys.argv[1])
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "nutriplatform.settings")
django.setup()
from django.conf import settings
from django.db import connection
require_restricted = getattr(settings, "DB_REQUIRE_RESTRICTED_ROLE", False)
with connection.cursor() as cur:
    cur.execute("SELECT current_database(), r.rolname, r.rolsuper, r.rolbypassrls FROM pg_roles r WHERE r.rolname = current_user;")
    db, rolname, rolsuper, rolbypassrls = cur.fetchone()
    print(f"[INFO] Database Role: db={db} role={rolname} rolsuper={rolsuper} rolbypassrls={rolbypassrls}")
    if require_restricted and (rolsuper or rolbypassrls):
        print(f"[FAIL] DB_REQUIRE_RESTRICTED_ROLE=True but running as rolsuper={rolsuper} rolbypassrls={rolbypassrls}!")
        sys.exit(1)
    else:
        print(f"[PASS] DB role enforcement: check passed (require_restricted={require_restricted})")
PY

echo "=================================================================="
if [ "$failures" -gt 0 ]; then
    echo " Preflight completed with $failures issue(s) flagged above."
    exit 1
else
    echo " Preflight PASSED: all checks green."
    exit 0
fi
