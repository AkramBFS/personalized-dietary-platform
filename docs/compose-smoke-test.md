# Docker Compose Smoke Test & Deployment Verification Checklist

> [!WARNING]
> **Status: authored and config-validated only.** `docker-compose.yml`, `Caddyfile` and this checklist have been validated with `docker compose config -q` (exit 0 with a dummy `.env`; fails fast listing every missing required secret without one). **No image has been built and no container has been run**, because the Docker daemon is unavailable on the development machine. Every checkbox below is unexecuted until run on a host with a working Docker daemon.

This document provides the step-by-step verification checklist for deploying and validating the multi-container stack on a production or staging Linux VM with Docker and Docker Compose.

---

## 1. Prerequisites & Network Topology
- Docker Engine >= 24.0.0 and Docker Compose v2.
- Environment variables configured in `.env` (copied from `.env.docker.example`).
- Model weight file `best_foodinsseg.onnx` located in `ai-service/food_api/best_foodinsseg.onnx`.

### Ingress Topology (Caddy):
```
browser --> caddy (:80 / :443, the ONLY service with host ports)
              --> frontend:3000 (expose only; Next.js BFF, TRUSTED_PROXY_HOPS=1)
                    --> backend:8000 (expose only; Gunicorn, NUM_PROXIES=1)
                          --> worker / ai-service:8001 (internal_ai_net, no host ports)
```
- Caddy overwrites `X-Forwarded-For` with the TCP peer (`header_up X-Forwarded-For {remote_host}`), strips `CF-Connecting-IP`, and caps request bodies at 10 MB.
- `CADDY_SITE_ADDRESS=:80` serves plain HTTP (VM-IP demo); set it to a domain for automatic TLS. Add the VM IP/domain as `VM_HOST` so it is included in `ALLOWED_HOSTS`.

### Dual-Network Architecture:
1. `backend_net` (Standard bridge): Connects `frontend`, `backend`, `worker`, `postgres`, and `redis`. Allows outbound internet egress for external nutrition APIs and payment gateways.
2. `internal_ai_net` (`internal: true` bridge): Strictly isolated internal network with **no default gateway and no external internet access**. Connects `backend`, `worker`, and `ai-service`. The AI service publishes **no host ports** and cannot make outbound connections.

---

## 2. Verification Checklist

### Step 1: Build All Images
```bash
docker compose build --no-cache
```
- [ ] Backend image builds without errors (`python:3.11-slim`, non-root `appuser`, gunicorn installed).
- [ ] AI service image builds without errors (`opencv-python-headless` installed, non-root `appuser`).
- [ ] Frontend image builds without errors (multi-stage Next.js standalone build).

### Step 2: Model Missing Fail-Fast Verification (Strict Mode)
Verify that the AI service container safely exits non-zero if the model file is not mounted:
```bash
# Start AI service with a non-existent model mount path
docker run --rm \
  -e AI_SERVICE_SECRET_KEY="0123456789abcdef0123456789abcdef" \
  -e AI_MODEL_PATH="/models/non_existent.onnx" \
  personalized-dietary-platform-ai-service
```
- [ ] Container exits with non-zero code.
- [ ] Logs show: `FATAL: ONNX model file not found at /models/non_existent.onnx. Refusing to start AI service without model in production mode.`

### Step 3: Bring Up Stack & Migration Service
```bash
docker compose up -d
```
- [ ] One-shot `migrate` service runs `python manage.py migrate` and exits with code 0 (`Exited (0)`).
- [ ] `postgres` and `redis` services are healthy (`healthy` status via docker healthcheck).
- [ ] `backend` is running under Gunicorn (2 workers x 2 threads).
- [ ] `worker` daemon is running `python manage.py run_ai_worker`.
- [ ] `ai-service` is running with resource limits applied (`cpus: 3`, `mem_limit: 2048M`).
- [ ] `frontend` publishes **no host ports** (`expose: ["3000"]`); it is reachable only through `caddy`.
- [ ] `caddy` is the only service with published host ports (80/443).

### Step 4: Network Isolation & Port Publishing Verification
```bash
docker compose ps
```
- [ ] `ai-service` publishes **no host ports** (only reachable internally via `http://ai-service:8001` on `internal_ai_net`).
- [ ] `backend` publishes **no host ports** (`expose: ["8000"]` on `backend_net` only; never directly reachable from outside the Docker network).
- [ ] `entrypoint.sh` executes `python manage.py check -t nutriplatform --database default` before `gunicorn` starts (note: an empty `SECRET_KEY` fails immediately inside Django's settings bootstrap before `E001`, and `E004` requires non-empty `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` whenever `DEBUG=False`).
- [ ] Note: Content-Security-Policy in `frontend/next.config.ts` retains `'unsafe-eval' 'unsafe-inline'` in `script-src` and is unverified in a live browser with Stripe Elements without those directives.

### Step 5: Backend Liveness & Readiness Checks
```bash
# Dependency-free liveness probe
curl -f http://127.0.0.1:8000/api/v1/health/live/
# Expected: {"status":"ok","service":"nutriplatform-backend"}

# Dependency check
curl -f http://127.0.0.1:8000/api/v1/health/
# Expected: {"database":"healthy","cache":"healthy"}
```
- [ ] `GET /api/v1/health/live/` returns 200 OK (<10ms).
- [ ] `GET /api/v1/health/` returns 200 OK.

### Step 6: End-to-End Ingestion Smoke Test
```bash
# Submit sample meal image through the Django BFF
curl -X POST http://127.0.0.1:8000/api/v1/client/calorie-tracker/ai/ \
  -H "Authorization: Bearer <VALID_JWT_ACCESS_TOKEN>" \
  -F "image=@ai-service/food_api/test_images/f1.jpg" \
  -F "meal_type=lunch"
```
- [ ] Request returns `202 Accepted` with `log_id` / `status="queued"`.
- [ ] Background worker claims job via PostgreSQL `SKIP LOCKED`.
- [ ] Inference completes successfully and transitions status to `pending_user_review`.
- [ ] Output includes detected ingredients, mass estimates, and nutrition breakdown.

### Step 7: Stripe Webhook Forwarding & Preflight Verification (Local / Test Mode)
```bash
# Run preflight check (zero secret output; verifies key prefixes, account match, loopback bindings, and DB role)
./scripts/preflight.sh   # or powershell -ExecutionPolicy Bypass -File scripts/preflight.ps1

# Forward signed Stripe snapshot events to the Django webhook endpoint using the backend's STRIPE_SECRET_KEY
STRIPE_API_KEY="$STRIPE_SECRET_KEY" stripe listen --all-snapshot --forward-to localhost:8000/api/v1/checkout/webhook/
```
- [ ] `STRIPE_PUBLISHABLE_KEY` is served dynamically by the backend checkout API (`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is removed from frontend build args and templates).
- [ ] `stripe listen --print-secret` (with `STRIPE_API_KEY=$STRIPE_SECRET_KEY`) matches `STRIPE_WEBHOOK_SECRET` in `backend/nutriplatform/.env`.
