@echo off
setlocal
cd /d "%~dp0"
set "TOOLS=%~dp0scrcpy-win64-v5.2"
if not exist "%TOOLS%\scrcpy.exe" goto missing
echo Airdrift Mobile - USB connection
echo Connect one Android phone with a USB data cable.
echo Enable USB debugging and approve this computer on the phone.
"%TOOLS%\adb.exe" -d get-state >nul
if errorlevel 1 goto disconnected
echo.
echo [1] Open phone mirror
echo [2] Install or update Airdrift Mobile and open it
echo [3] Exit
choice /C 123 /N /M "Choose 1, 2 or 3 "
if errorlevel 3 exit /b 0
if errorlevel 2 goto install
"%TOOLS%\scrcpy.exe" --select-usb --no-audio --window-title="Airdrift Mobile"
if errorlevel 1 goto failed
exit /b 0
:install
"%TOOLS%\adb.exe" -d install -r "%~dp0Airdrift-Mobile-1.0.0.apk"
if errorlevel 1 goto failed
"%TOOLS%\adb.exe" -d shell am start -n com.airdrift.mobile/.MainActivity
if errorlevel 1 goto failed
exit /b 0
:missing
echo Extract the entire Airdrift USB archive before starting.
goto failed
:disconnected
echo Check the cable and authorization prompt, then reconnect one USB device.
:failed
pause
exit /b 1
