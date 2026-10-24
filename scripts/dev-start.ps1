# scripts/dev-start.ps1
# Starts the complete Nutriplatform local development stack
param (
    [switch]$NoFrontend,
    [switch]$NoWorker,
    [switch]$NoStripe
)

$ErrorActionPreference = "Stop"
$ROOT_DIR = (Resolve-Path "$PSScriptRoot\..").Path
$BACKEND_ENV = Join-Path $ROOT_DIR "backend\nutriplatform\.env"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Starting Nutriplatform Development Environment  " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Start AI Service
Write-Host "[1/5] Starting AI Service (Uvicorn on port 8001)..." -ForegroundColor Green
$aiProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT_DIR\ai-service\food_api'; python -m uvicorn app:app --host 127.0.0.1 --port 8001" -PassThru

# 2. Start Django Web Server
Write-Host "[2/5] Starting Django Web Server (port 8000)..." -ForegroundColor Green
$djangoProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT_DIR\backend\nutriplatform'; python manage.py runserver 127.0.0.1:8000" -PassThru

# 3. Start AI Queue Worker
if (-not $NoWorker) {
    Write-Host "[3/5] Starting AI Queue Worker..." -ForegroundColor Green
    $workerProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT_DIR\backend\nutriplatform'; python manage.py run_ai_worker --concurrency 1" -PassThru
}

# 4. Start Next.js Frontend
if (-not $NoFrontend) {
    Write-Host "[4/5] Starting Frontend Dev Server (port 3000)..." -ForegroundColor Green
    $frontendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT_DIR\frontend'; npm run dev" -PassThru
}

# 5. Start Stripe Webhook Listener (only if Stripe CLI exists and STRIPE_SECRET_KEY is present)
if (-not $NoStripe) {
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

    $hasStripeKey = $false
    if (Test-Path $BACKEND_ENV) {
        $hasStripeKey = (python -c "import dotenv; be=dotenv.dotenv_values(r'$BACKEND_ENV'); k=(be.get('STRIPE_SECRET_KEY') or '').strip(); print('1' if k.startswith('sk_test_') else '0')") -eq "1"
    }

    if ($stripeExe -and $hasStripeKey) {
        Write-Host "[5/5] Starting Stripe Webhook Listener (stripe listen --all-snapshot --forward-to localhost:8000/api/v1/checkout/webhook/)..." -ForegroundColor Green
        $stripeProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:STRIPE_API_KEY=(python -c `"import dotenv; print((dotenv.dotenv_values(r'$BACKEND_ENV').get('STRIPE_SECRET_KEY') or '').strip())`"); & '$stripeExe' listen --all-snapshot --forward-to localhost:8000/api/v1/checkout/webhook/" -PassThru
    } else {
        Write-Host "[5/5] Skipping Stripe webhook listener: Stripe CLI or test STRIPE_SECRET_KEY not present." -ForegroundColor Yellow
    }
}

Write-Host "`nAll dev services launched in separate windows." -ForegroundColor Yellow
Write-Host "Backend API:  http://127.0.0.1:8000"
Write-Host "AI Service:   http://127.0.0.1:8001"
Write-Host "Frontend:     http://localhost:3000"
