@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "PORT=44444"
where php.exe >nul 2>&1
if errorlevel 1 (
  echo [SearchPoint] PHP not found in PATH.
  echo Install PHP 8.2+ and restart Windows.
  exit /b 1
)
:findport
netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul 2>&1
if not errorlevel 1 (
  set /a PORT+=1
  goto findport
)
if not exist ".swith" mkdir ".swith"
echo %PORT%>".swith\local-port.txt"
echo [SearchPoint] Starting local server on http://127.0.0.1:%PORT%
start "SearchPoint Local Server" /min php.exe -S 127.0.0.1:%PORT% local-router.php
exit /b 0
