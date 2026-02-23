@echo off
REM Quick startup script for Recruitment Hub

echo.
echo ========================================
echo  Recruitment Hub - Admin Backend Setup
echo ========================================
echo.

REM Check if .env exists
if not exist ".env" (
    echo [!] .env file not found!
    echo [*] Creating .env from .env.example...
    copy ".env.example" ".env"
    echo [*] .env created. Please edit it with your MongoDB URI and admin credentials.
    echo [*] Then run this script again.
    pause
    exit /b
)

REM Check if node_modules exists
if not exist "node_modules" (
    echo [*] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [!] npm install failed. Check your internet connection or npm configuration.
        pause
        exit /b
    )
)

REM Create admin user
echo.
echo [*] Creating admin account...
node create-admin.js
if errorlevel 1 (
    echo [!] Failed to create admin. Check MongoDB connection and .env file.
    pause
    exit /b
)

REM Start server
echo.
echo [*] Starting server on http://localhost:3000
echo [*] Admin login: http://localhost:3000/admin
echo [*] Press Ctrl+C to stop
echo.

node server.js
