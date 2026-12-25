@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Manjka Node.js. Namesti razlicico LTS z https://nodejs.org
  echo ali v PowerShellu zazeni:  winget install OpenJS.NodeJS.LTS
  echo Potem znova dvoklikni install.cmd.
  echo.
  pause
  exit /b 1
)
node "%~dp0install.mjs" %*
echo.
pause
