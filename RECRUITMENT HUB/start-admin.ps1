#!/usr/bin/env pwsh

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Recruitment Hub - Admin Backend Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "[!] .env file not found!" -ForegroundColor Yellow
    Write-Host "[*] Creating .env from .env.example..." -ForegroundColor Green
    
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "[✓] .env created" -ForegroundColor Green
        Write-Host "[*] Edit .env with your configuration:" -ForegroundColor Yellow
        Write-Host "    - MONGODB_URI (default: mongodb://localhost:27017/recruitment)" -ForegroundColor Gray
        Write-Host "    - JWT_SECRET (keep it secret!)" -ForegroundColor Gray
        Write-Host "    - ADMIN_EMAIL and ADMIN_PASSWORD" -ForegroundColor Gray
        Write-Host ""
        Read-Host "Press Enter to continue..."
    }
}

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "[*] Installing dependencies..." -ForegroundColor Green
    npm install
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[!] npm install failed" -ForegroundColor Red
        Write-Host "    Check your internet connection or run from Command Prompt" -ForegroundColor Yellow
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Create admin user
Write-Host ""
Write-Host "[*] Creating admin account..." -ForegroundColor Green
node create-admin.js

if ($LASTEXITCODE -ne 0) {
    Write-Host "[!] Failed to create admin account" -ForegroundColor Red
    Write-Host "    Check MongoDB connection and .env file" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

# Start server
Write-Host ""
Write-Host "[✓] Admin account created!" -ForegroundColor Green
Write-Host ""
Write-Host "[*] Starting server..." -ForegroundColor Green
Write-Host "    API:   http://localhost:3000" -ForegroundColor Cyan
Write-Host "    Admin: http://localhost:3000/admin" -ForegroundColor Cyan
Write-Host "    App:   http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "[*] Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

node server.js
