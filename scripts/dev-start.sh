#!/usr/bin/env bash
# scripts/dev-start.sh
# Starts the complete Nutriplatform local development stack

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_ENV="$ROOT_DIR/backend/nutriplatform/.env"

echo "=================================================="
echo " Starting Nutriplatform Development Environment   "
echo "=================================================="

cleanup() {
    echo -e "\nShutting down dev background services..."
    kill $(jobs -p) 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# 1. Start AI Service
echo "[1/5] Starting AI Service (Uvicorn on port 8001)..."
(cd "$ROOT_DIR/ai-service/food_api" && python -m uvicorn app:app --host 127.0.0.1 --port 8001) &

# 2. Start Django Web Server
echo "[2/5] Starting Django Web Server (port 8000)..."
(cd "$ROOT_DIR/backend/nutriplatform" && python manage.py runserver 127.0.0.1:8000) &

# 3. Start AI Queue Worker
echo "[3/5] Starting AI Queue Worker..."
(cd "$ROOT_DIR/backend/nutriplatform" && python manage.py run_ai_worker --concurrency 1) &

# 4. Start Next.js Frontend
echo "[4/5] Starting Frontend Dev Server (port 3000)..."
(cd "$ROOT_DIR/frontend" && npm run dev) &

# 5. Start Stripe Webhook Listener (only if Stripe CLI exists and keys are present)
if command -v stripe >/dev/null 2>&1 && [ -f "$BACKEND_ENV" ]; then
    HAS_SK="$(python -c "import dotenv; k=(dotenv.dotenv_values('$BACKEND_ENV').get('STRIPE_SECRET_KEY') or '').strip(); print('1' if k.startswith('sk_test_') else '0')")"
    if [ "$HAS_SK" = "1" ]; then
        echo "[5/5] Starting Stripe Webhook Listener (stripe listen --all-snapshot --forward-to localhost:8000/api/v1/checkout/webhook/)..."
        (STRIPE_API_KEY="$(python -c "import dotenv; print((dotenv.dotenv_values('$BACKEND_ENV').get('STRIPE_SECRET_KEY') or '').strip())")" stripe listen --all-snapshot --forward-to localhost:8000/api/v1/checkout/webhook/) &
    else
        echo "[5/5] Skipping Stripe webhook listener: test STRIPE_SECRET_KEY not present in backend/nutriplatform/.env."
    fi
else
    echo "[5/5] Skipping Stripe webhook listener: Stripe CLI or backend/nutriplatform/.env not found."
fi

echo "All dev services running. Press Ctrl+C to stop all."
wait
