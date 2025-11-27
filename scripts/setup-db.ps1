# Database Setup Script for Dashboard Application
# Run this script after Docker Desktop is running

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   Dashboard Database Setup Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Check Docker
Write-Host "Checking Docker..." -ForegroundColor Yellow
$dockerRunning = $false
try {
    $dockerInfo = docker info 2>&1
    if ($dockerInfo -match "Server:") {
        if ($dockerInfo -notmatch "failed to connect") {
            $dockerRunning = $true
            Write-Host "✓ Docker is running" -ForegroundColor Green
        }
    }
}
catch {
    Write-Host "✗ Docker check failed" -ForegroundColor Red
}

if (-not $dockerRunning) {
    Write-Host "✗ Docker is NOT running" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please start Docker Desktop and run this script again." -ForegroundColor Yellow
    Write-Host "You can start Docker Desktop from the Windows Start menu." -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "Starting database containers..." -ForegroundColor Yellow
docker-compose up -d

Write-Host ""
Write-Host "Waiting for PostgreSQL to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Check if PostgreSQL is responding
$maxAttempts = 30
$attempt = 0
$pgReady = $false

while ($attempt -lt $maxAttempts -and -not $pgReady) {
    $attempt++
    try {
        $result = docker exec dashboard-postgres pg_isready -U dashboard_user 2>&1
        if ($LASTEXITCODE -eq 0) {
            $pgReady = $true
            Write-Host "✓ PostgreSQL is ready" -ForegroundColor Green
        }
        else {
            Write-Host "  Waiting for PostgreSQL... ($attempt/$maxAttempts)" -ForegroundColor Gray
            Start-Sleep -Seconds 2
        }
    }
    catch {
        Write-Host "  Waiting for PostgreSQL... ($attempt/$maxAttempts)" -ForegroundColor Gray
        Start-Sleep -Seconds 2
    }
}

if (-not $pgReady) {
    Write-Host "✗ PostgreSQL did not become ready in time" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Running Prisma migrations..." -ForegroundColor Yellow
npx prisma migrate dev --name init

Write-Host ""
Write-Host "Seeding database with demo data..." -ForegroundColor Yellow
npm run db:seed

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "   Database Setup Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "You can now run: npm run dev" -ForegroundColor Cyan
Write-Host "Then open: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Demo credentials:" -ForegroundColor Yellow
Write-Host "  Tenant: acme" -ForegroundColor White
Write-Host "  Email: admin@acme.com" -ForegroundColor White
Write-Host "  Password: Admin123!" -ForegroundColor White
