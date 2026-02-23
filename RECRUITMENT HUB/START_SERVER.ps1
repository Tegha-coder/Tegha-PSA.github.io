# Recruitment Hub - Windows Quick Start Script
# This script starts MongoDB and the Node.js server

Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "🚀 Recruitment Hub - Quick Start" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Cyan

# Check if MongoDB is already running
Write-Host "`n[INFO] Checking MongoDB status..." -ForegroundColor Yellow
$mongoProcess = Get-Process mongod -ErrorAction SilentlyContinue
if ($mongoProcess) {
    Write-Host "✅ MongoDB is already running (PID: $($mongoProcess.Id))" -ForegroundColor Green
} else {
    Write-Host "❌ MongoDB is not running. Attempting to start..." -ForegroundColor Yellow
    try {
        # Try to start MongoDB service
        Start-Service MongoDB -ErrorAction Stop
        Write-Host "✅ MongoDB service started" -ForegroundColor Green
        Start-Sleep -Seconds 2
    } catch {
        Write-Host "⚠️  Could not start MongoDB service. Make sure it's installed:" -ForegroundColor Yellow
        Write-Host "   https://docs.mongodb.com/manual/tutorial/install-mongodb-on-windows/" -ForegroundColor Cyan
        Write-Host "`nYou can try starting MongoDB manually:" -ForegroundColor Yellow
        Write-Host "   mongod --dbpath 'C:\Program Files\MongoDB\Server\7.0\data'" -ForegroundColor Cyan
    }
}

# Check if Node.js is installed
Write-Host "`n[INFO] Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js $nodeVersion is installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed!" -ForegroundColor Red
    Write-Host "   Download from: https://nodejs.org/" -ForegroundColor Cyan
    exit 1
}

# Check if npm modules are installed
Write-Host "`n[INFO] Checking npm dependencies..." -ForegroundColor Yellow
if (-Not (Test-Path ".\node_modules")) {
    Write-Host "⚠️  node_modules not found. Installing dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "✅ Dependencies already installed" -ForegroundColor Green
}

# Start the server
Write-Host "`n[INFO] Starting Recruitment Hub server..." -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Cyan
& node server.js
