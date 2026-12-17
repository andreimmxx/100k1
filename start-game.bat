@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Для запуска через localhost нужен Node.js.
  pause
  exit /b 1
)
node server.js
pause
