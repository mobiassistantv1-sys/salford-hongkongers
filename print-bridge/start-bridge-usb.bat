@echo off
title Yau Oi Cafe print bridge (USB)
rem Double-click to start. Optional: start-bridge-usb.bat "Printer name"
:loop
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bridge-usb.ps1" -Printer "%~1"
echo Bridge stopped - restarting in 5 seconds...
timeout /t 5 >nul
goto loop
