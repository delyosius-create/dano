@echo off
echo ========================================
echo       Unscripted - Starting Servers
echo ========================================
echo.

REM Check if we're in the right directory
if not exist "backend" (
    echo ERROR: backend folder not found!
    echo Please run this script from the unscripted folder
    echo.
    pause
    exit /b
)

if not exist "frontend" (
    echo ERROR: frontend folder not found!
    echo Please run this script from the unscripted folder
    echo.
    pause
    exit /b
)

echo [1/2] Starting Backend Server...
echo.
start "Unscripted Backend" cmd /k "cd backend && npm start"

timeout /t 3 /nobreak > nul

echo [2/2] Starting Frontend Server...
echo.
start "Unscripted Frontend" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo    Both servers are starting!
echo ========================================
echo.
echo Backend: http://localhost:3000
echo Frontend: Will open automatically in browser
echo.
echo Two new windows have opened:
echo   - Backend server (keep running)
echo   - Frontend server (keep running)
echo.
echo Press any key to close this window...
pause > nul
