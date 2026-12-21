@echo off
rem Asks the running Start of this folder to stop.
cd /d "%~dp0" || exit /b 1
if exist "LocalData\" echo stop> "LocalData\stop.request"
echo Stop requested.
