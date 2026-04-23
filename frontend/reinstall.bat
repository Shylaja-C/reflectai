@echo off
echo Cleaning node_modules...
rd /s /q node_modules 2>nul
del /f package-lock.json 2>nul
echo Installing packages...
npm install
echo Done!
