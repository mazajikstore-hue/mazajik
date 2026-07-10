@echo off
setlocal

cd /d F:\mazajik
if not exist "APKs" mkdir APKs

if exist "android\app\src\main\res\app_icons" rmdir /s /q "android\app\src\main\res\app_icons"

echo ================================
echo   Building Mazajik APKs (3)
echo ================================

echo [0/3] Fixing VERSION_17 in node_modules...
powershell -Command "(Get-Content node_modules\@capacitor\android\capacitor\build.gradle) -replace 'VERSION_21','VERSION_17' | Set-Content node_modules\@capacitor\android\capacitor\build.gradle"

call :build customer
call :build driver
call :build store

echo.
echo ================================
echo   ALL DONE
echo ================================
dir /b APKs\*.apk
echo.
echo Each app now has a different package id, so they install side by side.
pause
exit /b 0

:build
set "A=%~1"
echo.
echo ================================
echo   Building %A%
echo ================================
echo [1] config
copy /Y "config\%A%.json" capacitor.config.json >nul
echo [2] set app id + name
powershell -ExecutionPolicy Bypass -File "config\set_app.ps1" %A%
copy /Y "config\strings_%A%.xml" "android\app\src\main\res\values\strings.xml" >nul
echo [3] web build
set "APP=%A%"
call npm run build
if errorlevel 1 ( echo WEB BUILD FAILED for %A% & pause & exit /b 1 )
echo [4] cap copy
call npx cap sync android
if errorlevel 1 ( echo CAP COPY FAILED for %A% & pause & exit /b 1 )
echo [5] fix VERSION_17 in app
powershell -Command "(Get-Content android\app\capacitor.build.gradle) -replace 'VERSION_21','VERSION_17' | Set-Content android\app\capacitor.build.gradle"
echo [6] copy %A% icon + splash
xcopy "app_icons\%A%\res" "android\app\src\main\res" /E /Y /I >nul
echo [7] build APK (may take several minutes)
cd android
call .\gradlew assembleDebug
if errorlevel 1 ( echo APK BUILD FAILED for %A% & cd .. & pause & exit /b 1 )
cd ..
copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "APKs\mazajik_%A%.apk" >nul
echo DONE: APKs\mazajik_%A%.apk
exit /b 0
