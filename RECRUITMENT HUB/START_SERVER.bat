@echo off
REM Recruitment Hub - Windows Quick Start (Batch Script)
REM This script starts MongoDB and the Node.js server

echo ===========================================
echo Recruitment Hub - Quick Start
echo ===========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed!
    echo Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo [INFO] Checking Node.js installation...
for /f "tokens=*" %%i in ('node --version 2^>nul') do (
    echo  Node.js %%i is installed
)
echo.

REM Check MongoDB
echo [INFO] Checking MongoDB...
tasklist | find /i "mongod" >nul
if %errorlevel% equ 0 (
    echo  MongoDB is already running
) else (
    echo [WARNING] MongoDB is not running
    echo Attempting to start MongoDB service...
    net start MongoDB >nul 2>&1
    if %errorlevel% equ 0 (
        echo  MongoDB service started
        timeout /t 2 /nobreak
    ) else (
        echo  Could not start MongoDB service
        echo  Make sure it's installed: https://www.mongodb.com/try/download/community
        echo.
    )
)
echo.

REM Check npm modules
echo [INFO] Checking dependencies...
if not exist "node_modules\" (
    echo  Installing npm dependencies...
    call npm install
    echo.
) else (
    echo  Dependencies already installed
    echo.
)

REM Start the server
echo ===========================================
echo Starting Recruitment Hub Server...
echo ===========================================
echo.
node server.js

pause
