@echo off
rem LEONE - Regie du cinema : double-clic pour lancer (ou : lancer-regie.bat -Check / -Test / -Film)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0regie.ps1" %*
if errorlevel 1 pause
