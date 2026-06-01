@echo off
echo ========================================
echo    Hello Bro - Quick Start

echo.
echo Starting Hello Bro...
echo.
echo Starting server on port 5000...
start "Hello Bro Server" cmd /k "npm run server:dev"
start "Hello Bro Client" cmd /k "npm run client:dev"
echo    Hello Bro is starting...
echo ========================================
echo.
echo Server: http://localhost:5000
echo Client: http://localhost:3000
echo Database: SQLite (local)
echo.
echo Press any key to open the application...
pause >nul

start http://localhost:3000

echo.
echo Application opened in browser!
echo.
echo To stop all services, close the command windows
echo or press Ctrl+C in each terminal
echo.
pause
