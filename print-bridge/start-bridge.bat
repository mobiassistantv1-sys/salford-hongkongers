@echo off
title Yau Oi Cafe print bridge
rem Change the IP below if the printer's self-test slip shows a different one.
:loop
node "%~dp0bridge.mjs" 192.168.178.50
echo Bridge stopped - restarting in 5 seconds...
timeout /t 5 >nul
goto loop
