# Workstream Handoff: Asynchronous AI Calorie Estimation Pipeline

This document details the architectural decisions, database contracts, RLS isolation policies, operational deployment order, and adjacent workstreams for the NutriPlatform AI Calorie Estimation system.

---

## 1. Row-Level Security (RLS) Operational Contract

The database enforces multi-tenant Row-Level Security (RLS) on PostgreSQL across all sensitive tables, including `ai_calorie_logs`.

### 1.1 Session Variables & The `is_staff` Staff Super-Alias Reality
The PostgreSQL session variables configured in `RLSMiddleware` and `set_rls_context()` are:
- `app.current_user_id`: Integer string of the authenticated user's ID (`User.id`), or `''` when unauthenticated.
- `app.is_staff`: `'true'` if user is staff/admin/superuser or during elevated system worker execution, else `'false'`.
- `app.is_system_worker`: `'true'` when executing background worker or internal maintenance operations, else `'false'`.

> [!IMPORTANT]
> **Operational Contract Correction**: Database policy probing confirmed that **zero RLS policies** in PostgreSQL evaluate `app.is_system_worker` directly. Every policy across all 7 RLS tables (`ai_calorie_logs`, `clients`, `consultations`, `daily_progress_metrics`, `invoices`, `patient_notes`, `user_plans`) checks `current_setting('app.is_staff', true) = 'true'`.
> When `set_rls_context(is_system_worker=True)` is called, it explicitly sets `app.is_staff = 'true'`. It functions as a **full staff super-alias** across every tenant table in the system.
> **Worker Cross-Tenant Scope**: The background worker daemon (`run_ai_worker`) still has and requires **full cross-tenant access** via `set_rls_context(is_system_worker=True)` to discover queued jobs, recover stale leases across all tenants, and enforce SLA deadlines.

### 1.2 Policy Definition on `ai_calorie_logs`
```sql
CREATE POLICY rls_ai_calorie_logs_isolation ON ai_calorie_logs
FOR ALL
TO PUBLIC
USING (
    EXISTS (
        SELECT 1 FROM clients c
        WHERE c.client_id = ai_calorie_logs.client_id
          AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
    )
    OR current_setting('app.is_staff', true) = 'true'
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM clients c
        WHERE c.client_id = ai_calorie_logs.client_id
          AND c.user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
    )
    OR current_setting('app.is_staff', true) = 'true'
);
```

### 1.3 Operation Context Matrix (SELECT & UPDATE Operations)

| Operation | SQL Commands | Execution Context & Session Variables | Policy Clause Required |
| :--- | :--- | :--- | :--- |
| **Claim Next Job** (`claim_next_job`) | `SELECT ... WHERE status = 'queued' FOR UPDATE SKIP LOCKED`<br>`UPDATE ai_calorie_logs SET status = 'processing', lease_token = ..., claimed_at = ...` | System Worker Context:<br>`app.current_user_id = ''`<br>`app.is_staff = 'true'`<br>`app.is_system_worker = 'true'` | `current_setting('app.is_staff', true) = 'true'` (Cross-tenant job discovery & atomic claim) |
| **Stale Recovery & Requeue** (`recover_stale_leases`) | `SELECT ... WHERE status = 'processing' AND claimed_at < threshold`<br>`UPDATE ai_calorie_logs SET status = 'queued', lease_token = NULL, retry_count = retry_count + 1` | System Worker Context:<br>`app.current_user_id = ''`<br>`app.is_staff = 'true'`<br>`app.is_system_worker = 'true'` | `current_setting('app.is_staff', true) = 'true'` (Cross-tenant lease reclamation) |
| **SLA Deadline Expiration** (`recover_stale_leases`) | `SELECT ... WHERE status IN ('queued', 'processing') AND logged_at < deadline`<br>`UPDATE ai_calorie_logs SET status = 'failed', error_code = 'AI_INFERENCE_TIMEOUT'` | System Worker Context:<br>`app.current_user_id = ''`<br>`app.is_staff = 'true'`<br>`app.is_system_worker = 'true'` | `current_setting('app.is_staff', true) = 'true'` (Cross-tenant SLA deadline enforcement) |
| **Complete Job Finalize** (`complete_job`) | `UPDATE ai_calorie_logs SET status = 'pending_user_review', raw_prediction = ..., total_calories = ... WHERE id = %s AND lease_token = %s` | **Job Owner Context**:<br>`app.current_user_id = <client.user.id>`<br>`app.is_staff = 'false'`<br>`app.is_system_worker = 'false'` | `EXISTS (SELECT 1 FROM clients c WHERE c.client_id = ai_calorie_logs.client_id AND c.user_id = current_setting('app.current_user_id', true)::integer)` (Strict tenant isolation) |
| **Global Queue Cap** (`submit`) | (Planned for Release 4: `get_ai_queue_cap_metrics()`) | Currently Web Tier Elevation (`is_system_worker=True`) | `current_setting('app.is_staff', true) = 'true'` |
| **Queue Position** (`status`) | (Planned for Release 4: `get_ai_queue_position()`) | Currently Web Tier Elevation (`is_system_worker=True`) | `current_setting('app.is_staff', true) = 'true'` |
| **Deadline Fallback** (`status`) | (Planned for Release 4: `evaluate_ai_job_deadline()`) | Currently Web Tier Elevation (`is_system_worker=True`) | `current_setting('app.is_staff', true) = 'true'` |
| **Staff Queue Health** (`queue-health`) | (Planned for Release 4: `get_ai_queue_health()`) | Currently Authenticated Staff Context | `current_setting('app.is_staff', true) = 'true'` |

### 1.4 Web Tier Elevation Elimination (Planned for Release 4)
The 4 web-tier elevation points in `client/views.py` currently elevate to `is_system_worker=True` (which sets `app.is_staff='true'`) inside `try...finally` blocks. This migration to 4 narrow `SECURITY DEFINER` functions is **planned for Release 4, not yet executed**. In production today, the background worker and these 4 web endpoints retain cross-tenant access via the staff alias. In Release 4, web endpoints will lose this elevation completely.

### 1.5 Test Database Non-Superuser Role
PostgreSQL superusers bypass RLS policies unconditionally (`BYPASSRLS`). Automated security tests switch database sessions to the unprivileged role `nutriplatform_app` (`SET ROLE nutriplatform_app;`) to strictly verify that cross-tenant access is rejected by PostgreSQL.

---

## 2. Safe Production Deployment Order

The rollout must follow this exact sequence:

1. **Step 1: Apply Database Migrations (0007–0009)**:
   - Run `python manage.py migrate client` on PostgreSQL.
   - Adds queue fields, lease tokens, attempt counters, and state choices directly on `AICalorieLog`.
2. **Step 2: Start Background AI Worker Daemon**:
   - Launch `python manage.py run_ai_worker --poll-interval 0.5` as a managed daemon process.
   - The worker begins polling the database queue with `SELECT FOR UPDATE SKIP LOCKED`.
3. **Step 3: Deploy Backend & Frontend Simultaneously with Flag Enabled**:
   - Deploy web backend (Workstream D) and frontend (Workstream E) together with `AI_ASYNC_PIPELINE=True`.
   - The flag remains `False` until both backend and frontend ship to production together.

---

## 3. Shared Security Modules (`backend/nutriplatform/utils/upload_security.py`)

- `validate_request_content_length(request, max_bytes)`: Fast pre-body validation on HTTP Content-Length header to reject oversized payloads before buffering.
- `validate_and_sanitize_image(uploaded_file, destination_prefix, max_size_bytes, allowed_formats)`: Enforces MIME types, magic bytes, Pillow `Image.verify()`, strips EXIF metadata, and saves with safe UUIDv4 filename.
- `validate_and_normalize_meal_image(uploaded_file)`: Bounds AI image uploads (10 MB ceiling, 40 MP decompression bomb limit, 2048 px max side downscale, JPEG 85 optimization).

---

## 4. Full Adjacent Issues List (From Original Plan)

1. **Request-Wide Transactions (`ATOMIC_REQUESTS`)**:
   - Django `ATOMIC_REQUESTS = True` wraps the entire HTTP request in a database transaction. Holding open transactions during outbound AI inference or third-party nutrition calls causes connection pool exhaustion. Views making network calls must use explicit, localized transaction blocks.
2. **Wildcard `ALLOWED_HOSTS`**:
   - `ALLOWED_HOSTS = ['*']` in settings must be restricted to explicit production domains before deployment.
3. **Default DRF Throttles**:
   - Lack of default global throttles for unauthenticated endpoints. Throttling is currently applied per-view.
4. **UTC Date Bug in Daily Progress**:
   - Date calculations using local `datetime.date.today()` instead of `timezone.now().date()`, causing timezone boundary shifts for client progress metrics.
5. **Open Redis Health Endpoint**:
   - Health check endpoints exposing raw internal cache connection strings or diagnostic details to unauthenticated callers.
6. **Photo Retention & Storage Cleanup**:
   - Orphaned meal images in storage when jobs are cancelled, failed, or discarded without an automated cleanup lifecycle policy.
7. **Profile & Cover Photo Serving in Containers**:
   - Serving user profile pictures and cover photos in containerized environments without public object storage or authenticated proxying.
8. **CI PostgreSQL 15 vs 17 Mismatch**:
   - GitHub Actions CI runner uses PostgreSQL 15, whereas Docker Compose and production environments use PostgreSQL 17. CI runners should be standardized on PostgreSQL 17.
9. **JWT Blacklisting Table Cleanup**:
   - `OutstandingToken` and `BlacklistedToken` tables grow indefinitely without a periodic cron job running `flushexpiredtokens`.

---

## 5. Media Serving & Upload Security (Release 2)

### 5.1 Authoritative 4-Tier Media Classification
All media requests are routed exclusively through Django's `AuthoritativeMediaServeView` mounted at `media/<path:file_path>`. The legacy `static(settings.MEDIA_URL)` helper has been completely removed across both `DEBUG=True` and `DEBUG=False`.

| Tier | Path Prefix / Asset | Access Control Policy | Content Disposition | Header & Security Enforcements |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | `certifications/*` | **Staff Only** (`user.is_staff` or superuser). Anonymous and non-staff receive 401/403. | `attachment; filename="certification.<ext>"` (Forces download, prevents browser execution) | `X-Content-Type-Options: nosniff`<br>`Content-Security-Policy: default-src 'none'; sandbox` |
| **Tier 2** | `profiles/clients/*` | **Owner, Assigned Nutritionist, or Staff**.<br>- Owner: `Client.user == request.user`<br>- Assigned: `NutritionistPatient` active relationship<br>- Staff: `user.is_staff`<br>Other users receive 403. | `inline` | `X-Content-Type-Options: nosniff`<br>`Content-Security-Policy: default-src 'none'; sandbox` |
| **Tier 3** | `profiles/nutritionists/*`, `plans/covers/*`, `posts/*`, defaults | **Authenticated Users** (or public for exact default placeholders: `default_avatar.png`, `default_nutri.png`, `default_plan_cover.jpg`). Anonymous requests for tenant assets receive 401. | `inline` | `X-Content-Type-Options: nosniff`<br>`Content-Security-Policy: default-src 'none'; sandbox` |
| **Tier 4** | `ai_logs/*` | **Hard Blocked**. Returns HTTP 404 unconditionally, even if the file exists on disk, in both `DEBUG=True` and `DEBUG=False`. | N/A | Never served via HTTP. Internal worker access only. |

### 5.2 RLS Independence & Explicit-Check Contract
1. **RLS Independence**: Today, Django runs under the PostgreSQL superuser (`postgres`), which unconditionally bypasses RLS (`BYPASSRLS`). The avatar check must never rely on RLS alone. Authorization in `AuthoritativeMediaServeView` performs explicit Python/ORM joins:
   - Client ownership: `Client.objects.filter(user=request.user, profile_photo_url=clean_path).exists()`
   - Assigned nutritionist: `NutritionistPatient.objects.filter(nutritionist__user=request.user, client__profile_photo_url=clean_path).exists()`
2. **Restricted Role Compatibility**: When testing or executing under `SET ROLE nutriplatform_app`, the view initializes RLS context via `set_rls_context(request.user)` so tenant queries execute safely under PostgreSQL RLS.
3. **Prohibition of Web Elevation**: Web-tier serving code must **never** set `app.is_staff = 'true'` or `app.is_system_worker = 'true'`.
4. **Preservation Guarantee for RLS Workstream**: The RLS workstream must preserve the `nutritionist_patients` visibility for assigned nutritionists when switching connection pools to `nutriplatform_app`.

### 5.3 Frontend Media Proxying Architecture
- **Route Handler**: Next.js App Router implements `/api/backend/media/[...path]` in `frontend/src/app/api/backend/media/[...path]/route.ts`.
- **HttpOnly Cookie Forwarding**: Browsers cannot access `access_token` via JavaScript for `<img>` tags or `<a href>` links. Same-origin proxying ensures the browser includes the HttpOnly session cookie on every media request. The route handler forwards it as `Authorization: Bearer <token>` to upstream Django.
- **Automatic Token Refresh**: If upstream returns 401, the route handler exchanges `refresh_token` for a fresh `access_token`, updates the client session cookie, and retries the upstream request.
- **Universal Resolution**: `resolveApiUrl(url)` in `frontend/src/lib/api.ts` maps relative media paths and localhost backend URLs to `/api/backend/media/...` in both browser and SSR contexts.

### 5.4 Deployment Order & Rollback Strategy
1. **Pre-Deployment Audit**:
   - Run `python manage.py audit_and_sanitize_media --dry-run` to inspect all media files and generate an inventory of valid vs non-conforming files.
2. **Production Media Sanitization (`--apply`)**:
   - Run `python manage.py audit_and_sanitize_media --apply`.
   - Rejects are moved to an out-of-tree quarantine directory (`../media_quarantine_<timestamp>`).
   - A JSON mapping file (`quarantine_mapping_<timestamp>.json`) records `original_path`, `new_path`, and hashes.
   - Rollback is instantaneous by executing an out-of-tree script copying original files back from quarantine using the mapping file.
3. **Deploy Code & Configuration**:
   - Deploy backend code removing `static(settings.MEDIA_URL)` and mounting `AuthoritativeMediaServeView`.
   - Deploy Next.js frontend with `/api/backend/media/[...path]` route handler and updated `resolveApiUrl`.
4. **Release 3 Note (Throttling Scope)**:
   - `/media/<path:file_path>` is assigned a dedicated DRF throttle scope (`media_serving`, default `300/minute` via `MediaServingRateThrottle`) to prevent volumetric download abuse without exhausting general API budgets.

---

## 6. Configuration Hardening, Boot Checks & Secrets Hygiene (Release 3)

### 6.1 Host, Transport, Proxy & Client-IP Forwarding Rules
1. **`ALLOWED_HOSTS`**:
   - Driven by `ALLOWED_HOSTS` env var (default `localhost,127.0.0.1,[::1],backend,frontend`). `testserver` is appended only when `TESTING=True` and is never in the production default list.
2. **Client-IP Extraction (`TRUSTED_PROXY_HOPS` & `NUM_PROXIES`)**:
   - Next.js BFF routes (`frontend/src/lib/proxyHeaders.ts`) and Django (`users/throttles.py:get_client_ip`) default to `TRUSTED_PROXY_HOPS=0` and `NUM_PROXIES=0`.
   - When `<= 0`, client-supplied `X-Forwarded-For` and `CF-Connecting-IP` headers are completely ignored/stripped.
   - When `> 0`, both layers select the hop `N` positions from the right (`hops[len(hops) - N]`), and if `X-Forwarded-For` has fewer than `N` hops or is absent, they refuse to trust any client-supplied value and fall back to `undefined` / `REMOTE_ADDR`.
   - `TRUSTED_PROXY_HOPS=1` / `NUM_PROXIES=1` is only safe **behind the compose `caddy` service** (see 6.4), which overwrites `X-Forwarded-For` from the TCP peer. Without such a proxy, any client can spoof it. In `docker-compose.yml`, `backend` (`expose: ["8000"]`) and `frontend` (`expose: ["3000"]`) publish no host ports; only `caddy` does.
3. **HSTS & CSP Notes**:
   - Both Django (`SECURE_HSTS_SECONDS`) and Next.js (`frontend/next.config.ts`) use a conservative `max-age=300` without `preload` or `includeSubDomains`.
   - The Content-Security-Policy in `frontend/next.config.ts` retains `'unsafe-eval' 'unsafe-inline'` in `script-src` for Release 3 and is **unverified in a real browser with live Stripe Elements** without those directives.

### 6.2 Boot Checks (`python manage.py check -t nutriplatform --database default`)
Executed in `backend/nutriplatform/entrypoint.sh` prior to launching `gunicorn` (never via `--deploy` and never inside `wsgi.py` or `AppConfig.ready()`):
- **`nutriplatform.E001` (`SECRET_KEY`)**: Rejects keys `< 32` chars, starting with `django-insecure-`, or matching known placeholders when `DEBUG=False`. *(Note: an empty `SECRET_KEY=""` fails earlier inside Django's own settings bootstrap with `ImproperlyConfigured: The SECRET_KEY setting must not be empty.` before system checks run.)*
- **`nutriplatform.E002` (`AI_SERVICE_SECRET_KEY` / `AI_SERVICE_SECRET_KEYS`)**: Rejects missing, `< 16` char, or placeholder shared secrets when `DEBUG=False`.
- **`nutriplatform.E003` (`FIELD_ENCRYPTION_KEYS` / `ENCRYPTION_PRIMARY_KEY`)**: Rejects missing or known test-placeholder Fernet keys when `DEBUG=False`.
- **`nutriplatform.E004` (`STRIPE_SECRET_KEY` & `STRIPE_WEBHOOK_SECRET`)**: Requires non-empty, non-placeholder Stripe keys for any `DEBUG=False` boot (`PAYMENTS_MODE=fake` is only permitted when `DEBUG=True`).
- **`nutriplatform.E005` (`PAYMENTS_MODE`)**: Forbids `PAYMENTS_MODE='fake'` when `DEBUG=False`.
- **`nutriplatform.W001` / `nutriplatform.E006` (Runtime DB Role)**: Queries `pg_roles` on `--database default`. Emits `nutriplatform.W001` Warning in Release 3 (`DB_REQUIRE_RESTRICTED_ROLE=False`), upgrades to `nutriplatform.E006` Error in Release 4 (`DB_REQUIRE_RESTRICTED_ROLE=True`), and supports emergency break-glass (`ALLOW_SUPERUSER_DB_ROLE=True`, which logs `CRITICAL` and downgrades to `W001`).

### 6.3 Secret Rotation Checklist & Zero-Downtime Runbook
1. **Restricted Database Role (`nutriplatform_app`) Password Rotation**:
   - The bootstrap password literal in `client/migrations/0006_force_row_level_security.py` is **in git history**. Rotation is **required before any shared deployment**.
   - Do **not** edit applied migration `client/migrations/0006_force_row_level_security.py`.
   - Rotate via `scripts/rotate_db_role_password.sh` / `.sql`. The password is read from the `NEW_APP_DB_PASSWORD` env var (or stdin) and loaded in psql with `\getenv`; it is never passed on the psql command line:
     ```bash
     NEW_APP_DB_PASSWORD="<strong-random-password>" ./scripts/rotate_db_role_password.sh
     ```
   - **Deployment Order for Password Rotation**:
     1. **Generate new password**: Create a strong random password (`python -c "import secrets; print(secrets.token_urlsafe(32))"`).
     2. **ALTER ROLE in PostgreSQL**: Run `scripts/rotate_db_role_password.sh` (or `scripts/rotate_db_role_password.ps1`) as database owner (`postgres`). The script executes `ALTER ROLE nutriplatform_app WITH PASSWORD ...` and verifies connection as `nutriplatform_app`.
     3. **Update Secrets Store / `.env`**: Update `DB_PASSWORD` in the secrets store or backend `.env`.
     4. **Restart Services**: Restart `backend` and `worker` to pick up the updated database credentials.
   - Update `DB_PASSWORD` in `.env` when switching `DB_USER=nutriplatform_app` in Release 4.
2. **Field Encryption Keys (`MultiFernet` Zero-Downtime Rotation)**:
   - Generate a new Fernet key: `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`.
   - Set `FIELD_ENCRYPTION_KEYS=<new_fernet_key>,<old_fernet_key>` (or `ENCRYPTION_PRIMARY_KEY=<new_fernet_key>` and `ENCRYPTION_FALLBACK_KEYS=<old_fernet_key>`) in `.env` and restart `backend` and `worker`. `MultiFernet` encrypts all new writes with `<new_fernet_key>` while transparently decrypting existing rows encrypted with `<old_fernet_key>`.
   - Re-encrypt existing rows with `python manage.py encrypt_legacy_sensitive_data` (`client/management/commands/encrypt_legacy_sensitive_data.py`), then retire `<old_fernet_key>` from `FIELD_ENCRYPTION_KEYS`.
3. **Internal AI Service Shared Secret (`AI_SERVICE_SECRET_KEYS`)**:
   - Generate a new 32-byte hex secret: `python -c "import secrets; print(secrets.token_hex(32))"`.
   - Step 1: Set `AI_SERVICE_SECRET_KEYS=<new_secret>,<old_secret>` on `ai-service` first and restart `ai-service` (it accepts both keys during rotation).
   - Step 2: Set `AI_SERVICE_SECRET_KEY=<new_secret>` (or `AI_SERVICE_SECRET_KEYS=<new_secret>,<old_secret>`) on `backend` and `worker` and restart them.
   - Step 3: Remove `<old_secret>` from `AI_SERVICE_SECRET_KEYS` on `ai-service`.
4. **Django `SECRET_KEY`, Stripe, Groq & CalorieNinjas Keys**:
   - Rotating `SECRET_KEY` invalidates active JWTs; run `python manage.py flushexpiredtokens` after rotation.
   - Rotate `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `GROQ_API_KEY`, and `CALORIE_NINJAS_KEY` in the provider dashboards, update `.env`, and restart `backend` and `worker`.


### 6.4 Ingress (Caddy) & Compose Status
- Topology: `caddy` (only service publishing host ports 80/443) -> `frontend:3000` (expose only, `TRUSTED_PROXY_HOPS=1`) -> `backend:8000` (expose only, `NUM_PROXIES=1`) -> `worker` / `ai-service:8001` on `internal_ai_net`.
- `Caddyfile` sets `header_up X-Forwarded-For {remote_host}` (overwrites any client value), strips `CF-Connecting-IP`, caps bodies at 10 MB, and serves `CADDY_SITE_ADDRESS` (`:80` = plain-HTTP VM demo, a domain = automatic TLS). `VM_HOST` is appended to `ALLOWED_HOSTS`.
- **Docker Compose is authored and config-validated (`docker compose config -q`), not built or run.** The Docker daemon is unavailable on the development machine; see `docs/compose-smoke-test.md`.

- **Proxy-hop defaults:** local dev (`.env.example` / `.env.docker.example` templates, no proxy) uses `NUM_PROXIES=0` and `TRUSTED_PROXY_HOPS=0`, so client `X-Forwarded-For` is ignored. `docker-compose.yml` **hard-sets both to 1** (not read from `.env`) because they are only correct with the Caddy ingress in front. Never set 1 without such a proxy.

### 6.5 Release Gate
> [!CAUTION]
> Do not deploy payments, uploads or hardening until the live Stripe run passes and `AI_ASYNC_PIPELINE` ships with the frontend.

### 6.6 Rotation Priorities (history exposure)
**Rotate now** (full values are in pushed git history):

1. Local PostgreSQL password (`DB_PASSWORD`, printed in `docs/temp/MASTER_IMPLEMENTATON_PLAN.md:359`): `ALTER ROLE postgres PASSWORD ...`, then update `.env`.
2. `nutriplatform_app` role password (literal in migration `0006`): `NEW_APP_DB_PASSWORD=... ./scripts/rotate_db_role_password.sh`.

**Rotate only if exposed** (history holds only truncated prefixes; real values live in untracked `.env` files):
- Groq key and CalorieNinjas key (4-6 character prefixes in history; rotate if the `.env` files, backups or shared screens were ever exposed).
- `AI_SERVICE_SECRET_KEY` (follow the zero-downtime `AI_SERVICE_SECRET_KEYS` runbook in 6.3).
- `ENCRYPTION_PRIMARY_KEY`: **rotating it is not enough on its own.** Existing ciphertext stays under the old key until you run `python manage.py encrypt_legacy_sensitive_data` to re-encrypt every row, and the old key must stay in `FIELD_ENCRYPTION_KEYS` / `ENCRYPTION_FALLBACK_KEYS` until that finishes; dropping it earlier makes those rows unreadable.


### 6.7 Stripe Webhook Listener & Preflight (`scripts/preflight.ps1` / `scripts/preflight.sh`)
- `STRIPE_PUBLISHABLE_KEY` is delivered solely by the backend checkout endpoints (`POST /api/v1/checkout/create/` and `GET /api/v1/checkout/<id>/`); `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` has been removed from `frontend/Dockerfile`, `docker-compose.yml`, and `.env` templates.
- `scripts/dev-start.ps1` and `scripts/dev-start.sh` automatically launch:
  ```bash
  STRIPE_API_KEY="$STRIPE_SECRET_KEY" stripe listen --all-snapshot --forward-to localhost:8000/api/v1/checkout/webhook/
  ```
  when the Stripe CLI and a test `STRIPE_SECRET_KEY` are present, ensuring the CLI listener always authenticates to the exact same Stripe account as the backend.
- `scripts/preflight.ps1` and `scripts/preflight.sh` verify (without printing secret values): key prefixes/lengths (`sk_test_`, `pk_test_`, `whsec_`), that `STRIPE_PUBLISHABLE_KEY` is a `pk_` key and not `sk_`, that `stripe listen --print-secret` under `STRIPE_API_KEY` matches `STRIPE_WEBHOOK_SECRET`, no `sk_live_` keys exist, Redis (`6379`) and PostgreSQL (`5432`) bind to loopback only, current DB role (`rolname`, `rolsuper`, `rolbypassrls`), service liveness, and `.env` gitignore status.


## 7. Database Role Switch (Release 4, Session 4a)

Branch: `feature/db-role-switch` (from `feature/hardening-secrets`). `AI_ASYNC_PIPELINE=False` is kept.

### 7.1 Migration `client.0010_rls_hardening_and_ai_queue_functions`
- `rls_ai_calorie_logs_isolation` is the ONLY policy that honours `app.is_system_worker = 'true'`. All other policies check owner / `app.is_staff` only.
- `premium_subscriptions`: `ENABLE` + `FORCE ROW LEVEL SECURITY`, policy `rls_premium_subscriptions_isolation` (owner via `clients.user_id`, or staff).
- `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public` for tables and sequences to `nutriplatform_app`.
- Four `SECURITY DEFINER` functions owned by `postgres` (BYPASSRLS), `SET search_path = pg_catalog, public`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE` to `nutriplatform_app`:
  `get_ai_queue_cap_metrics()`, `get_ai_queue_position(bigint)`, `evaluate_ai_job_deadline(bigint, integer)`, `get_ai_queue_health(integer)` (staff only, raises 42501 otherwise). Position and deadline functions verify the caller owns the log (or is staff).
- Reversible; verified forward, reverse (`migrate client 0009`), forward again, on an empty DB and on a copy of `NutriPlat_db`.

### 7.2 Code changes
- `client/views.py`: no `set_rls_context(is_system_worker=True)` remains in the web tier; the four call sites use the functions via `_db_*` helpers.
- `client/job_queue.py`: `is_system_worker=True` now sets `app.is_staff='false'`; `complete_job` no longer joins `clients`.
- Only `claim_next_job`, `complete_job`, `fail_job` (worker) set `is_system_worker`.
- `utils/media_views.py`, `marketplace/checkout_views.py` (refund webhook) and the management commands use transaction-local RLS context.
- Security architecture note: session-variable RLS guards against missed filters, not against SQL injection, since an attacker with arbitrary SQL can SET the variables.

### 7.3 Tests
`client/tests/test_rls_step3_functions.py` (6 tests): function ownership/staff rules, FORCE RLS binds a non-BYPASSRLS definer, `is_system_worker` reaches only `ai_calorie_logs`, web request cannot inject the flag, `premium_subscriptions` isolation, default privileges.

### 7.4 Known test-run caveat
`users...test_historical_committed_tokens_rejected_and_blacklisted` fails on a stale `--keepdb` test DB (also with these changes stashed) and passes on a fresh DB. Run the suite without `--keepdb` for the release gate.


---

## 8. Database Role Switch & Privilege Hardening (Release 4, Session 4b)

Branch: `feature/db-role-switch`. Runtime role switched to `nutriplatform_app` with `DB_REQUIRE_RESTRICTED_ROLE=True`.

### 8.1 Definitive Role Separation Matrix

| Operational Capability | Database Owner (`postgres`) | Restricted Application Role (`nutriplatform_app`) |
| :--- | :--- | :--- |
| **Superuser / BYPASSRLS** | Yes (`rolsuper=True`, `rolbypassrls=True`) | **No** (`rolsuper=False`, `rolbypassrls=False`) |
| **Schema DDL & Migrations** | `CREATE`, `ALTER`, `DROP TABLE / INDEX / FUNCTION` | **Denied** (no DDL privileges in schema `public`) |
| **TRUNCATE, REFERENCES, TRIGGER** | Full | **Denied** (Revoked across all 45 public tables in migration `client.0011`) |
| **Test Suite Provisioning** | Creates scratch test database & runs migrations | Denied |
| **Test Fixture Setup / Teardown** | Runs setup & unconstrained cleanup in `RestrictedRoleDiscoverRunner` | Denied table truncation |
| **Runtime HTTP Web Requests** | Not permitted at runtime (`nutriplatform.E006` blocks boot) | **Active Role** via `SET ROLE nutriplatform_app;` (bound by RLS) |
| **Worker Daemons (`run_ai_worker`)** | Not permitted at runtime | **Active Role** via `SET ROLE nutriplatform_app;` (bound by RLS) |
| **Audit Log Tables** | Full | Append-only: `INSERT, SELECT` on `stripe_event_logs`, `axes_accessfailurelog`, `django_admin_log` |

### 8.2 Definitive Per-Table Grant Matrix (Raw `\dp` Verification)

Verified from `information_schema.role_table_grants` under `nutriplatform_app`:

| Table Name | Granted Privileges | Revoked / Prohibited Privileges | RLS Status | Security Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `ai_calorie_logs` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Tenant isolated by `client.user_id` or `is_staff` / `is_system_worker` |
| `auth_group` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Django auth group configuration |
| `auth_group_permissions` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Django auth group mapping |
| `auth_permission` | **SELECT** | INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Read-only static permission lookup |
| `axes_accessattempt` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Lockout attempt counter tracking |
| `axes_accessattemptexpiration` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Lockout expiration tracking |
| `axes_accessfailurelog` | **SELECT, INSERT** | UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Immutable audit log of failed login attempts |
| `axes_accesslog` | SELECT, INSERT, UPDATE | DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Login session log; UPDATE permitted only for `logout_time` |
| `blogs` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Public content managed via application permissions |
| `checkout_sessions` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Stripe checkout mapping; tenant checked via DRF query filter |
| `clients` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Tenant isolated by `user_id` or `is_staff` |
| `comments` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | User comments on blog posts |
| `consultations` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Isolated by client or nutritionist `user_id` or `is_staff` |
| `countries` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Reference lookup table |
| `daily_progress_metrics` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Isolated by client `user_id` or `is_staff` |
| `django_admin_log` | **SELECT, INSERT** | UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Immutable Django admin action audit log |
| `django_content_type` | **SELECT** | INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Read-only static Django metadata |
| `django_migrations` | **SELECT** | INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Read-only migration history lookup at runtime |
| `django_session` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Django web session store |
| `feedback_to_admin` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Feedback inquiries to admin |
| `goals` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Reference lookup table |
| `invoices` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Isolated by client or nutritionist `user_id` or `is_staff` |
| `languages` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Reference lookup table |
| `notifications` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | User notification alerts |
| `nutritionist_availability` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Nutritionist calendar slots |
| `nutritionist_holidays` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Nutritionist holiday schedule |
| `nutritionist_languages` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Nutritionist language mapping |
| `nutritionist_patients` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Nutritionist-client relationship assignment |
| `nutritionists` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Nutritionist professional profiles |
| `patient_notes` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Isolated by assigned nutritionist or client `user_id` or `is_staff` |
| `plan_moderation_logs` | **SELECT, INSERT** | UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Immutable plan approval audit log |
| `plan_ratings` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Ratings and reviews for meal plans |
| `plans` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Meal plans marketplace catalog |
| `posts` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Social / forum posts |
| `premium_subscriptions` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Isolated by client `user_id` or `is_staff` |
| `service_reviews` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Service reviews |
| `specializations` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Reference lookup table |
| `stripe_event_logs` | **SELECT, INSERT** | UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER | No | Append-only idempotency ledger of incoming Stripe webhooks |
| `subscription_tier_pricing` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Pricing catalog for subscription tiers |
| `token_blacklist_blacklistedtoken` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Revoked JWT blacklist entries |
| `token_blacklist_outstandingtoken` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Issued JWT refresh token tracking |
| `user_plans` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | **RLS Forced** | Isolated by client `user_id` or `is_staff` |
| `users` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Core authentication & user identity |
| `users_groups` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Django user group relationships |
| `users_user_permissions` | SELECT, INSERT, UPDATE, DELETE | TRUNCATE, REFERENCES, TRIGGER | No | Django user explicit permissions |

### 8.3 Security Architecture: What RLS Does and Does Not Protect

> [!WARNING]
> **RLS Boundary Threat Model**:
> 1. **Protection Scope**: Session-variable Row-Level Security (`app.current_user_id`, `app.is_staff`, `app.is_system_worker`) strictly protects against **missed application-level WHERE filters** and **tenant cross-contamination** within authorized application workflows.
> 2. **SQL Injection Limit**: RLS does **NOT** protect against arbitrary SQL injection. An attacker capable of executing arbitrary SQL queries can execute `SET LOCAL app.is_staff = 'true'` or `SET LOCAL app.current_user_id = '<target_id>'`, immediately defeating policy restrictions.
> 3. **Direct User Privilege Escalation**: Because `nutriplatform_app` holds `UPDATE` on the `users` table, an attacker with SQL injection can modify `users.is_staff = True` or `users.role = 'high_admin'`. RLS must be paired with prepared statements, strict input validation, and parameterized ORM queries.

### 8.4 Zero-Downtime Rollback Procedure

If the restricted role causes unexpected runtime regressions in production, execute this time-boxed rollback procedure (< 2 minutes):

1. **Activate Emergency Break-Glass**:
   - Update `backend/nutriplatform/.env`:
     ```ini
     ALLOW_SUPERUSER_DB_ROLE=True
     DB_USER=postgres
     DB_PASSWORD=<owner_db_password>
     ```
   - *Note*: If `ALLOW_SUPERUSER_DB_ROLE=True` is omitted, boot check `nutriplatform.E006` will immediately abort startup.
2. **Restart Services**:
   - `docker compose restart backend worker` (or `systemctl restart nutriplatform-backend nutriplatform-worker`).
3. **Verify Audit Trail**:
   - Check application logs to confirm the critical warning was emitted:
     `CRITICAL ... [SECURITY RISK] Database connected as superuser/BYPASSRLS role 'postgres'. This bypasses Row Level Security!`
   - Note: `axes_accesslog` records user authentication attempts, not database superuser bypass events. The `nutriplatform.security` audit logger provides the authoritative bypass trail.
4. **Re-Verify Health**:
   - Execute `scripts/preflight.sh` (or `scripts/preflight.ps1`). It will report warning `W001` instead of error `E006`.
5. **Post-Rollback Triage**:
   - Investigate the specific failing query or missing grant using `run_command` logs or PostgreSQL logs (`log_min_messages = error`).
   - Fix in a forward migration or grant script before re-enabling restricted role.

### 8.5 Corrections from Session 4a

1. **Checkout Modes**:
   - Live checkout tests in Step 5 used **Real Stripe Test Mode** (`PAYMENTS_MODE=live` with `sk_test_...` and real test payment methods `pm_card_visa` forwarded by `stripe listen`).
   - Fake mode (`PAYMENTS_MODE=fake` with `pi_test_...` synthetic tokens) is strictly confined to local unit tests where network calls are mocked.
2. **AI Execution Mode**:
   - `AI_ASYNC_PIPELINE=False` is the permanent repository default. The AI inference call executes synchronously/inline within the web request handler.
   - `AI_ASYNC_PIPELINE=True` was activated exclusively during Step 5.2 live verification to validate `AICalorieLog` queueing (`HTTP 202`), worker daemon claiming (`run_ai_worker --once`), and staff queue-health reporting, after which it was restored to `False`.
3. **User ID Sequence & Database Seeding**:
   - In earlier test runs, user ID 7 was created during manual API probing as a temporary superuser. That row and all transient scratch test fixtures have been removed from the database.
   - The authoritative `seed_demo_accounts` command idempotently provisions `demo_nutritionist` (ID 1), `demo_client` (ID 1), and `demo_admin` (ID 3). Duplicate reference entries in `Country` were removed to ensure clean re-seeding.
