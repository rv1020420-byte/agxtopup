@echo off
setlocal enabledelayedexpansion

REM AGXTOPUP Android APK Build Script (Windows)
REM প্রয়োজন: Node.js 20+, Java JDK 17+, Android Studio / Android SDK

cd /d "%~dp0\.."

echo 1) Web app build hocche (npm run build)...
call npm install || exit /b 1
call npm run build || exit /b 1

echo 2) Capacitor setup hocche...
if not exist "capacitor.config.json" copy /y "apk-build\capacitor.config.json" "capacitor.config.json"
call npm install @capacitor/core @capacitor/cli @capacitor/android || exit /b 1

if not exist "android" (
  call npx cap add android || exit /b 1
)

echo 3) Android project sync hocche...
call npx cap sync android || exit /b 1

echo 4) APK compile hocche...
cd android
call gradlew.bat assembleDebug || exit /b 1

if not exist "..\apk-build\output" mkdir "..\apk-build\output"
copy /y "app\build\outputs\apk\debug\app-debug.apk" "..\apk-build\output\AGXTOPUP-debug.apk"

echo DONE! APK path: apk-build\output\AGXTOPUP-debug.apk
pause
