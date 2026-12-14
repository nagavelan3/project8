# Start Weather-Based Travel Recommendation Service
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host " Starting Weather-Based Travel Recommendation Service..." -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan

$backendPath = Join-Path $PSScriptRoot "backend"
$frontendPath = Join-Path $PSScriptRoot "frontend"

Write-Host "`n[1/2] Launching Backend Server on http://localhost:5000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$backendPath'; npm start"

Write-Host "[2/2] Launching Frontend Vite Client on http://localhost:5173..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendPath'; npm run dev"

Write-Host "`nApplication launched successfully!" -ForegroundColor Cyan
Write-Host "Open your browser at: http://localhost:5173`n" -ForegroundColor White
