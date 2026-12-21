@echo off
rem Starts the local ZeroFoodWaste from this folder. Keeps the window open when it fails.
cd /d "%~dp0" || exit /b 1
node --import tsx windows.mjs
if errorlevel 1 (
  if not defined NO_BROWSER (
    echo.
    pause
  )
  exit /b 1
)
