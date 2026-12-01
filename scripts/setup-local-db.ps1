# One-time local dev database setup. Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File scripts\setup-local-db.ps1
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

function Test-MySqlPort {
  try { $c = New-Object Net.Sockets.TcpClient; $c.Connect("127.0.0.1", 3306); $c.Close(); return $true } catch { return $false }
}

if (-not (Test-MySqlPort)) {
  $start = "C:\xampp\mysql_start.bat"
  if (-not (Test-Path $start)) {
    Write-Host "MySQL is not running and XAMPP was not found at C:\xampp." -ForegroundColor Red
    Write-Host "Install XAMPP from https://www.apachefriends.org (default folder C:\xampp), then run this again."
    exit 1
  }
  Write-Host "Starting XAMPP MySQL..."
  Start-Process -FilePath $start -WorkingDirectory "C:\xampp" -WindowStyle Minimized
  for ($i = 0; $i -lt 30 -and -not (Test-MySqlPort); $i++) { Start-Sleep -Seconds 1 }
  if (-not (Test-MySqlPort)) { Write-Host "MySQL did not start. Open the XAMPP Control Panel and check its log." -ForegroundColor Red; exit 1 }
}

Write-Host "MySQL is running. Creating database and users table..."
node scripts/setup-local-db.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Creating Offer Guide tables (Prisma migrations)..."
npx.cmd prisma migrate deploy
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`nDone. Restart 'npm run dev' and try signing in again." -ForegroundColor Green
