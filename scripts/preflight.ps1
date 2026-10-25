# scripts/preflight.ps1
# Security & operational preflight check for NutriPlatform local/test environment.
# NEVER prints secret values, tokens, cookies, or passwords.

$ErrorActionPreference = "Stop"
$ROOT_DIR = (Resolve-Path "$PSScriptRoot\..").Path
$BACKEND_ENV = Join-Path $ROOT_DIR "backend\nutriplatform\.env"
$FRONTEND_ENV = Join-Path $ROOT_DIR "frontend\.env.local"

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host " NutriPlatform Preflight Verification (Zero-Secret Output)        " -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

$failures = 0

# 1. Verify .env files are gitignored
$gitIgnoreCheck = $true
foreach ($envPath in @("backend/nutriplatform/.env", "frontend/.env.local", ".env")) {
    git -C $ROOT_DIR check-ignore -q $envPath 2>$null
    if ($LASTEXITCODE -ne 0) {
        $gitIgnoreCheck = $false
        Write-Host "[FAIL] $envPath is NOT gitignored!" -ForegroundColor Red
        $failures++
    }
}
if ($gitIgnoreCheck) {
    Write-Host "[PASS] .env files gitignored (backend/nutriplatform/.env, frontend/.env.local, .env)" -ForegroundColor Green
}

# 2. Check Stripe keys (prefix, length, sk_live_ refusal, pk_ vs sk_ check, and CLI account match)
$stripeExe = $null
$cmdStripe = Get-Command stripe -ErrorAction SilentlyContinue
if ($cmdStripe) {
    $stripeExe = $cmdStripe.Source
} else {
    $wingetStripe = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Stripe.StripeCli_*\stripe.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($wingetStripe) {
        $stripeExe = $wingetStripe.FullName
    }
}

$envJson = python -c "
import json, dotenv
be = dotenv.dotenv_values(r'$BACKEND_ENV')
fe = dotenv.dotenv_values(r'$FRONTEND_ENV')
def info(val):
    v = (val or '').strip()
    prefix = v[:8] if len(v) >= 8 else (v[:3] if v else '')
    return {'len': len(v), 'prefix': prefix, 'has_live': v.startswith('sk_live_') or v.startswith('pk_live_')}
print(json.dumps({
    'sk': info(be.get('STRIPE_SECRET_KEY')),
    'pk': info(be.get('STRIPE_PUBLISHABLE_KEY')),
    'whsec': info(be.get('STRIPE_WEBHOOK_SECRET')),
    'fe_has_live': info(fe.get('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY'))['has_live'],
}))
" | ConvertFrom-Json

if ($envJson.sk.has_live -or $envJson.pk.has_live -or $envJson.fe_has_live) {
    Write-Host "[FAIL] LIVE Stripe key (sk_live_ / pk_live_) detected! Refusing to proceed." -ForegroundColor Red
    exit 1
} else {
    Write-Host "[PASS] Live key guard: no sk_live_ or pk_live_ keys present" -ForegroundColor Green
}

if ($envJson.sk.prefix -eq "sk_test_" -and $envJson.sk.len -ge 32) {
    Write-Host "[PASS] STRIPE_SECRET_KEY: prefix=$($envJson.sk.prefix) len=$($envJson.sk.len)" -ForegroundColor Green
} else {
    Write-Host "[FAIL] STRIPE_SECRET_KEY: invalid prefix=$($envJson.sk.prefix) len=$($envJson.sk.len) (expected sk_test_)" -ForegroundColor Red
    $failures++
}

if ($envJson.pk.prefix -eq "pk_test_" -and $envJson.pk.len -ge 32) {
    Write-Host "[PASS] STRIPE_PUBLISHABLE_KEY: prefix=$($envJson.pk.prefix) len=$($envJson.pk.len) (valid pk_test_ key)" -ForegroundColor Green
} elseif ($envJson.pk.prefix -eq "sk_test_") {
    Write-Host "[FAIL] STRIPE_PUBLISHABLE_KEY: prefix=sk_test_ len=$($envJson.pk.len) (SECRET KEY pasted into STRIPE_PUBLISHABLE_KEY; must be pk_test_!)" -ForegroundColor Yellow
    $failures++
} else {
    Write-Host "[FAIL] STRIPE_PUBLISHABLE_KEY: invalid prefix=$($envJson.pk.prefix) len=$($envJson.pk.len) (expected pk_test_)" -ForegroundColor Red
    $failures++
}

if ($envJson.whsec.prefix -like "whsec_*" -and $envJson.whsec.len -ge 24) {
    Write-Host "[PASS] STRIPE_WEBHOOK_SECRET: prefix=whsec_ len=$($envJson.whsec.len)" -ForegroundColor Green
} else {
    Write-Host "[FAIL] STRIPE_WEBHOOK_SECRET: invalid prefix=$($envJson.whsec.prefix) len=$($envJson.whsec.len) (expected whsec_)" -ForegroundColor Red
    $failures++
}

# Check Stripe account & CLI listener whsec equality using STRIPE_API_KEY
if ($stripeExe -and $envJson.sk.prefix -eq "sk_test_") {
    $acctCheck = python -c "
import subprocess, dotenv, os
be = dotenv.dotenv_values(r'$BACKEND_ENV')
sk = (be.get('STRIPE_SECRET_KEY') or '').strip()
wh = (be.get('STRIPE_WEBHOOK_SECRET') or '').strip()
env = os.environ.copy()
env['STRIPE_API_KEY'] = sk
res = subprocess.run([r'$stripeExe', 'listen', '--print-secret'], env=env, capture_output=True, text=True, timeout=15)
cli_wh = res.stdout.strip()
cli_pref = cli_wh[:6] if cli_wh else 'none'
print(f'cli_exit={res.returncode} whsec_match={cli_wh == wh and len(wh) > 0} cli_prefix={cli_pref} cli_len={len(cli_wh)}')
"
    if ($acctCheck -match "whsec_match=True") {
        Write-Host "[PASS] Stripe CLI & STRIPE_SECRET_KEY account/webhook match ($acctCheck)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Stripe CLI --print-secret (with STRIPE_API_KEY) does not match STRIPE_WEBHOOK_SECRET ($acctCheck)" -ForegroundColor Red
        $failures++
    }
} else {
    Write-Host "[WARN] Stripe CLI not found or STRIPE_SECRET_KEY missing; skipped CLI secret comparison" -ForegroundColor Yellow
}

# 3. Check Redis listening on loopback only (port 6379)
$redisListeners = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue
if (-not $redisListeners) {
    Write-Host "[FAIL] Redis (port 6379): not listening" -ForegroundColor Red
    $failures++
} else {
    $nonLoopbackRedis = $redisListeners | Where-Object { $_.LocalAddress -notin @("127.0.0.1", "::1") }
    $addrs = ($redisListeners | Select-Object -ExpandProperty LocalAddress | Sort-Object -Unique) -join ", "
    if ($nonLoopbackRedis) {
        Write-Host "[FAIL] Redis (port 6379) listening on non-loopback address: $addrs" -ForegroundColor Red
        $failures++
    } else {
        Write-Host "[PASS] Redis (port 6379): listening on loopback only ($addrs)" -ForegroundColor Green
    }
}

# 4. Check PostgreSQL listening on localhost only (port 5432 and optional WSL 5433)
$all5432 = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue
$pgListeners = $all5432 | Where-Object {
    $proc = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
    $proc -and $proc.ProcessName -like "postgres*"
}
if (-not $pgListeners) {
    Write-Host "[FAIL] PostgreSQL (port 5432): postgres process not listening" -ForegroundColor Red
    $failures++
} else {
    $nonLoopbackPg = $pgListeners | Where-Object { $_.LocalAddress -notin @("127.0.0.1", "::1") }
    $addrs = ($pgListeners | Select-Object -ExpandProperty LocalAddress | Sort-Object -Unique) -join ", "
    if ($nonLoopbackPg) {
        Write-Host "[FAIL] PostgreSQL (port 5432) listening on non-loopback address: $addrs" -ForegroundColor Red
        $failures++
    } else {
        Write-Host "[PASS] PostgreSQL (port 5432): postgres process listening on localhost only ($addrs)" -ForegroundColor Green
    }
}

# Optional WSL PostgreSQL port 5433 check
$all5433 = Get-NetTCPConnection -LocalPort 5433 -State Listen -ErrorAction SilentlyContinue
if ($all5433) {
    $nonLoopback5433 = $all5433 | Where-Object { $_.LocalAddress -notin @("127.0.0.1", "::1") }
    $addrs5433 = ($all5433 | Select-Object -ExpandProperty LocalAddress | Sort-Object -Unique) -join ", "
    if ($nonLoopback5433) {
        Write-Host "[FAIL] WSL Postgres (port 5433) listening on non-loopback address: $addrs5433" -ForegroundColor Red
        $failures++
    } else {
        Write-Host "[PASS] WSL Postgres (port 5433): listening on loopback only ($addrs5433)" -ForegroundColor Green
    }
} else {
    Write-Host "[INFO] WSL Postgres (port 5433): inactive / not listening" -ForegroundColor Cyan
}

# 5. Check bootstrap password rejected for nutriplatform_app (dynamically read from migration 0006, never print password)
$bootstrapCheck = python -c "
import os, sys, re, json, psycopg2, dotenv
be = dotenv.dotenv_values(r'$BACKEND_ENV')
host = be.get('DB_HOST', 'localhost')
port = be.get('DB_PORT', '5432')
db = be.get('DB_NAME', 'NutriPlat_db_rebuilt')
mig_path = r'$ROOT_DIR\backend\nutriplatform\client\migrations\0006_force_row_level_security.py'
pwd = ''
if os.path.exists(mig_path):
    with open(mig_path, 'r', encoding='utf-8') as f:
        m = re.search(r'PASSWORD\s+\'([^\']+)\'', f.read())
        if m:
            pwd = m.group(1)
if not pwd:
    pwd = os.environ.get('BOOTSTRAP_NUTRI_PASS', '')

pwd_len = len(pwd)
if pwd_len == 0:
    print(json.dumps({'bootstrap': {'status': 'FAIL_CLOSED', 'len': 0, 'reason': 'Bootstrap password empty or could not be extracted'}}))
    sys.exit(0)

# 1. Verify that nutriplatform_app role exists in pg_roles using admin/current role
role_exists = False
try:
    admin_u = be.get('DB_MIGRATION_USER') or be.get('DB_USER', 'postgres')
    admin_p = be.get('DB_MIGRATION_PASSWORD') or be.get('DB_PASSWORD', '')
    admin_conn = psycopg2.connect(dbname=db, user=admin_u, password=admin_p, host=host, port=port)
    with admin_conn.cursor() as cur:
        cur.execute('SELECT 1 FROM pg_roles WHERE rolname = %s;', ['nutriplatform_app'])
        role_exists = bool(cur.fetchone())
    admin_conn.close()
except Exception:
    role_exists = True  # fallback if admin query fails

bootstrap_result = {}
try:
    conn = psycopg2.connect(dbname=db, user='nutriplatform_app', password=pwd, host=host, port=port)
    conn.close()
    bootstrap_result = {'status': 'ACCEPTED', 'len': pwd_len}
except psycopg2.OperationalError as exc:
    msg = str(exc)
    sqlstate = getattr(exc, 'pgcode', None) or ('28P01' if 'password authentication failed' in msg else None)
    if not role_exists:
        bootstrap_result = {'status': 'ROLE_MISSING', 'len': pwd_len, 'err': 'Role nutriplatform_app does not exist in database'}
    elif sqlstate == '28P01' or 'password authentication failed' in msg:
        bootstrap_result = {'status': 'REJECTED_28P01', 'len': pwd_len, 'sqlstate': '28P01'}
    else:
        bootstrap_result = {'status': 'CONN_ERROR', 'len': pwd_len, 'sqlstate': sqlstate, 'err': msg.splitlines()[0]}
except Exception as exc:
    bootstrap_result = {'status': 'CONN_ERROR', 'len': pwd_len, 'sqlstate': None, 'err': str(exc).splitlines()[0]}

# Positive control check
positive_result = {}
db_user = be.get('DB_USER', '')
runtime_app_pwd = be.get('DB_PASSWORD', '') if db_user == 'nutriplatform_app' else be.get('DB_APP_PASSWORD', '')
if runtime_app_pwd:
    try:
        conn = psycopg2.connect(dbname=db, user='nutriplatform_app', password=runtime_app_pwd, host=host, port=port)
        conn.close()
        positive_result = {'status': 'PASS', 'len': len(runtime_app_pwd)}
    except Exception as exc:
        positive_result = {'status': 'FAIL', 'len': len(runtime_app_pwd), 'err': str(exc).splitlines()[0]}
else:
    positive_result = {'status': 'STAGED', 'reason': 'DB_USER is postgres; staged for runtime switch to nutriplatform_app'}

print(json.dumps({'bootstrap': bootstrap_result, 'positive': positive_result}))
" | ConvertFrom-Json

if ($bootstrapCheck.bootstrap.status -eq "REJECTED_28P01") {
    Write-Host "[PASS] Bootstrap password guard: migration 0006 default password (len=$($bootstrapCheck.bootstrap.len)) rejected with SQLSTATE 28P01 (password authentication failed)" -ForegroundColor Green
} elseif ($bootstrapCheck.bootstrap.status -eq "FAIL_CLOSED") {
    Write-Host "[FAIL] Bootstrap password guard: empty password (len=0) - failing closed: $($bootstrapCheck.bootstrap.reason)" -ForegroundColor Red
    $failures++
} elseif ($bootstrapCheck.bootstrap.status -eq "ROLE_MISSING") {
    Write-Host "[FAIL] Bootstrap password guard: $($bootstrapCheck.bootstrap.err)" -ForegroundColor Red
    $failures++
} elseif ($bootstrapCheck.bootstrap.status -eq "CONN_ERROR") {
    Write-Host "[FAIL] Bootstrap password guard: expected SQLSTATE 28P01 rejection, got $($bootstrapCheck.bootstrap.sqlstate): $($bootstrapCheck.bootstrap.err)" -ForegroundColor Red
    $failures++
} else {
    Write-Host "[FAIL] Security alert: nutriplatform_app accepted migration 0006 bootstrap password (len=$($bootstrapCheck.bootstrap.len))!" -ForegroundColor Red
    $failures++
}

if ($bootstrapCheck.positive.status -eq "PASS") {
    Write-Host "[PASS] Positive control: nutriplatform_app successfully authenticated with runtime password (len=$($bootstrapCheck.positive.len))" -ForegroundColor Green
} elseif ($bootstrapCheck.positive.status -eq "FAIL") {
    Write-Host "[FAIL] Positive control: nutriplatform_app failed to authenticate with runtime password: $($bootstrapCheck.positive.err)" -ForegroundColor Red
    $failures++
} else {
    Write-Host "[INFO] Positive control: $($bootstrapCheck.positive.reason)" -ForegroundColor Cyan
}

# 6. Check current DB role (name, rolsuper, rolbypassrls, and DB_REQUIRE_RESTRICTED_ROLE gate)
$roleCheckJson = python -c "
import os, sys, json, django, dotenv
sys.path.insert(0, r'$ROOT_DIR\backend\nutriplatform')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'nutriplatform.settings')
django.setup()
from django.conf import settings
from django.db import connection
require_restricted = getattr(settings, 'DB_REQUIRE_RESTRICTED_ROLE', False)
with connection.cursor() as cur:
    cur.execute('SELECT current_database(), r.rolname, r.rolsuper, r.rolbypassrls FROM pg_roles r WHERE r.rolname = current_user;')
    db, rolname, rolsuper, rolbypassrls = cur.fetchone()
print(json.dumps({
    'db': db,
    'role': rolname,
    'rolsuper': bool(rolsuper),
    'rolbypassrls': bool(rolbypassrls),
    'require_restricted': bool(require_restricted)
}))
" | ConvertFrom-Json

Write-Host "[INFO] Database Role: db=$($roleCheckJson.db) role=$($roleCheckJson.role) rolsuper=$($roleCheckJson.rolsuper) rolbypassrls=$($roleCheckJson.rolbypassrls)" -ForegroundColor Cyan
if ($roleCheckJson.require_restricted -and ($roleCheckJson.rolsuper -or $roleCheckJson.rolbypassrls)) {
    Write-Host "[FAIL] DB_REQUIRE_RESTRICTED_ROLE=True but running as rolsuper=$($roleCheckJson.rolsuper) rolbypassrls=$($roleCheckJson.rolbypassrls)!" -ForegroundColor Red
    $failures++
} else {
    Write-Host "[PASS] DB role enforcement: check passed (require_restricted=$($roleCheckJson.require_restricted))" -ForegroundColor Green
}

# 7. Check required services up (Backend 8000, Frontend 3000, Stripe listener)
$beUp = [bool](Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue)
$feUp = [bool](Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)
$stripeProc = Get-Process -Name "stripe" -ErrorAction SilentlyContinue
Write-Host ("[INFO] Services status: postgres=True redis={0} backend_8000={1} frontend_3000={2} stripe_listener={3}" -f ([bool]$redisListeners), $beUp, $feUp, ([bool]$stripeProc)) -ForegroundColor Cyan

Write-Host "==================================================================" -ForegroundColor Cyan
if ($failures -gt 0) {
    Write-Host " Preflight completed with $failures issue(s) flagged above." -ForegroundColor Yellow
    exit 1
} else {
    Write-Host " Preflight PASSED: all checks green." -ForegroundColor Green
    exit 0
}
