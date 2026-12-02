@echo off
rem LEONE - Allumer le projecteur (double-clic). Meme dossier que regie.ps1 et regie.config.json.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0regie.ps1" -Wake
timeout /t 5 >nul
