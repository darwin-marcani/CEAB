$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'ceab-backend'
$frontend = Join-Path $root 'ceab-frontend'

Write-Host ''
Write-Host 'Iniciando CEAB...' -ForegroundColor Green
Write-Host ''

$mysqlActivo = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue

if (-not $mysqlActivo) {
    Write-Host 'Aviso: MySQL no parece estar activo en el puerto 3306.' -ForegroundColor Yellow
    Write-Host 'Abre XAMPP e inicia MySQL antes de usar el login.' -ForegroundColor Yellow
    Write-Host ''
}

if (-not (Test-Path $backend)) {
    throw "No se encontro la carpeta del backend: $backend"
}

if (-not (Test-Path $frontend)) {
    throw "No se encontro la carpeta del frontend: $frontend"
}

Start-Process powershell -ArgumentList @(
    '-NoProfile',
    '-NoExit',
    '-Command',
    "cd '$backend'; php artisan serve"
)

Start-Process powershell -ArgumentList @(
    '-NoProfile',
    '-NoExit',
    '-Command',
    "cd '$frontend'; npm.cmd start"
)

Write-Host 'Laravel: http://127.0.0.1:8000' -ForegroundColor Cyan
Write-Host 'Angular: http://localhost:4200' -ForegroundColor Cyan
Write-Host ''
Write-Host 'Cuando Angular termine de compilar, abre http://localhost:4200' -ForegroundColor Green
