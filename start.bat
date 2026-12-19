@echo off
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node serve.mjs
  goto :eof
)
where python >nul 2>nul
if not errorlevel 1 (
  echo Server: http://127.0.0.1:8642/  (Ctrl+C to stop)
  start "" cmd /c "timeout /t 1 /nobreak >nul & start "" http://127.0.0.1:8642/"
  python -m http.server 8642 --bind 127.0.0.1
  goto :eof
)
echo Node.js or Python not found. Install Node.js from https://nodejs.org/
pause
