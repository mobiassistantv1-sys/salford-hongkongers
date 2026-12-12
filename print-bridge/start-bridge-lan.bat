@echo off
title Yau Oi Cafe print bridge (network)
rem Change the IP below to the one on the printer's self-test slip.
set PRINTER_IP=192.168.178.50
:loop
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bridge-usb.ps1" -Ip %PRINTER_IP%
echo Bridge stopped - restarting in 5 seconds...
timeout /t 5 >nul
goto loop
