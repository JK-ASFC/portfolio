@echo off
rem ======================================================
rem  LEONE - Regie du cinema : double-clic pour ouvrir le menu
rem ======================================================
chcp 65001 >nul
cd /d "%~dp0"
set PS=powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0regie.ps1"
if /i "%~1"=="auto" ( %PS% & goto :eof )
if not "%~1"=="" ( %PS% %* & pause & goto :eof )

:menu
cls
echo.
echo   ==============================================
echo      LEONE  -  Regie du cinema
echo   ==============================================
echo.
echo     1.  Verifier  (projecteur, applis, site)
echo     2.  Tester    (avant-seance 90 s puis le film)
echo     3.  Demarrer la regie automatique
echo     4.  Lancer la regie au demarrage de Windows
echo     5.  Associer le projecteur (debogage sans fil, 1re fois)
echo     6.  Allumer le projecteur
echo     7.  Mettre le projecteur en veille
echo     8.  Installer / mettre a jour YouTube sans pub
echo     9.  Quitter
echo.
choice /c 123456789 /n /m "   Tape le numero de ton choix : "
if errorlevel 9 goto :eof
if errorlevel 8 goto adblock
if errorlevel 7 goto sleep
if errorlevel 6 goto wake
if errorlevel 5 goto pair
if errorlevel 4 goto startup
if errorlevel 3 goto auto
if errorlevel 2 goto test
if errorlevel 1 goto check

:check
%PS% -Check
pause
goto menu

:test
%PS% -Test
pause
goto menu

:auto
%PS%
pause
goto menu

:wake
%PS% -Wake
pause
goto menu

:sleep
%PS% -Sleep
pause
goto menu

:adblock
%PS% -AdBlock
pause
goto menu

:pair
%PS% -Pair
pause
goto menu

:startup
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Regie LEONE.lnk'); $s.TargetPath='%~f0'; $s.Arguments='auto'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Save()"
echo.
echo   C'est fait : la regie demarrera toute seule a chaque allumage du PC.
echo   (Pour annuler : Win + R, tape shell:startup, supprime "Regie LEONE".)
pause
goto menu
