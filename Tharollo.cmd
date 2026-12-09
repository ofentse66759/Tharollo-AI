@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer with npm is required to run Tharollo AI.
  pause
  exit /b 1
)
call npm run dev
