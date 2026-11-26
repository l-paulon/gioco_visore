@echo off
REM Doppio clic su questo file per avviare il gioco sul PC. Lascia aperta la finestra nera finche giochi.
cd /d "%~dp0"
start "" "http://localhost:8080"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
echo.
echo Se qui sopra vedi un errore rosso, fai una foto e mandala.
pause
