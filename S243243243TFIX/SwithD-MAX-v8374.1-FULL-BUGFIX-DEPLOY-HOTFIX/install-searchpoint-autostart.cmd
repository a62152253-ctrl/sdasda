@echo off
setlocal
cd /d "%~dp0"
set "TASK=SearchPoint Local Dev"
schtasks /Create /TN "%TASK%" /SC ONLOGON /TR "\"%~dp0start-searchpoint-local.cmd\"" /F >nul
if errorlevel 1 (
  echo Failed to install auto-start task.
  echo Try running this file as Administrator.
  pause
  exit /b 1
)
echo SearchPoint auto-start installed.
echo Server will start after Windows login on port 44444 or the next free port.
pause
