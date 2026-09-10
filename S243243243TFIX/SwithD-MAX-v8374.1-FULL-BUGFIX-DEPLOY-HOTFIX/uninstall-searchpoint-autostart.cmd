@echo off
schtasks /Delete /TN "SearchPoint Local Dev" /F
if errorlevel 1 echo Task was not installed or is already removed.
pause
