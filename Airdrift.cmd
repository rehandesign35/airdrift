@echo off
cd /d "%~dp0"
if not exist node_modules\electron\index.js (
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto failed
)
call npm start
if errorlevel 1 goto failed
exit /b
:failed
echo Airdrift could not start. Check the error above.
pause
