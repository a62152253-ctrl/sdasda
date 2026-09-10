@echo off
setlocal
cd /d "%~dp0"
echo Starting Swith v8374 deployment...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0DEPLOY-v8374.ps1"
set "EXIT_CODE=%ERRORLEVEL%"
if not "%EXIT_CODE%"=="0" echo Deployment failed with exit code %EXIT_CODE%.
exit /b %EXIT_CODE%