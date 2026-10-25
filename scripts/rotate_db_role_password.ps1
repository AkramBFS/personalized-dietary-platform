# =============================================================================
# Rotate the PostgreSQL password for the restricted 'nutriplatform_app' role.
# Reads password from $env:NEW_APP_DB_PASSWORD or securely from host console/stdin.
# =============================================================================
[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$newPassword = $env:NEW_APP_DB_PASSWORD
if ([string]::IsNullOrWhiteSpace($newPassword)) {
    if ([System.Console]::IsInputRedirected) {
        $newPassword = [System.Console]::In.ReadLine()
    } else {
        $sec = Read-Host -Prompt "Enter new password for nutriplatform_app" -AsSecureString
        $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
        $newPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}

if ([string]::IsNullOrWhiteSpace($newPassword)) {
    Write-Error "ERROR: Provide NEW_APP_DB_PASSWORD via environment variable or stdin."
    exit 1
}

$pgUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "postgres" }
$pgDb = if ($env:DB_NAME) { $env:DB_NAME } elseif ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "NutriPlat_db_rebuilt" }
$pgHost = if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }
$pgPort = if ($env:DB_PORT) { $env:DB_PORT } else { "5432" }

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendEnv = Join-Path (Split-Path -Parent $scriptDir) "backend\nutriplatform\.env"

# If PGPASSWORD is not set, load owner password from backend/.env so psql never hangs
if ([string]::IsNullOrWhiteSpace($env:PGPASSWORD) -and (Test-Path $backendEnv)) {
    $ownerPass = python -c "import dotenv; print(dotenv.dotenv_values(r'$backendEnv').get('DB_PASSWORD', ''))"
    if ($ownerPass) {
        $env:PGPASSWORD = $ownerPass.Trim()
    }
}
$sqlFile = Join-Path $scriptDir "rotate_db_role_password.sql"

$env:NEW_APP_DB_PASSWORD = $newPassword
& psql -U $pgUser -h $pgHost -p $pgPort -d $pgDb -f $sqlFile
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to rotate password via psql."
    exit $LASTEXITCODE
}

Write-Host "Verifying connection as nutriplatform_app..."
$env:PGPASSWORD = $newPassword
& psql -U nutriplatform_app -h $pgHost -p $pgPort -d $pgDb -c "SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Verification failed: cannot connect as nutriplatform_app with new password."
    exit $LASTEXITCODE
}

Write-Host "Password rotation and verification successful."
