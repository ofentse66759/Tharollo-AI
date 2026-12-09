@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install it from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
set PORT=4176
start "Izwi development server" /min node frontend\server.mjs %PORT%
timeout /t 2 /nobreak >nul
start "" http://localhost:%PORT%/
echo Izwi is running at http://localhost:%PORT%/
echo Keep the minimized server window open while using the dashboard.
pause
