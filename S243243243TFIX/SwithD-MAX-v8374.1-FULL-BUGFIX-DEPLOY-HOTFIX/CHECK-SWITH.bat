@echo off
setlocal EnableExtensions
cd /d "%~dp0"
call "%~dp0swith.cmd" doctor
if errorlevel 1 goto :failed
call "%~dp0swith.cmd" check --strict
if errorlevel 1 goto :failed
call "%~dp0swith.cmd" test
if errorlevel 1 goto :failed
echo.
echo [SWITH] Doctor + strict compile check + source tests passed.
pause
exit /b 0
:failed
set "CODE=%errorlevel%"
echo.
echo [SWITH] Validation failed with exit code %CODE%.
pause
exit /b %CODE%
