@echo off
setlocal EnableExtensions
cd /d "%~dp0"
call "%~dp0swith.cmd" doctor --verbose
set "CODE=%errorlevel%"
echo.
if "%CODE%"=="0" (echo [SWITH] Doctor: HEALTHY) else (echo [SWITH] Doctor found blocking issues. Exit code: %CODE%)
pause
exit /b %CODE%
