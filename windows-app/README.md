# Windows app

`100k1.exe` is a self-contained Windows desktop app. It opens the game in its own window and includes the game files, music, and local web server. Node.js and a separate browser are not required on the computer running the app.

## Build

Install Node.js 24 or newer, then run `build-windows.ps1` in PowerShell. The executable is written to `windows-app/dist/100k1.exe`.

The portable executable can be launched directly. The in-app browser window provides game controls, voice input, and music volume settings. Microphone access is granted only to the game's local window.

## Android

Android uses Capacitor with native Russian speech recognition and text-to-speech for reading the Big Game questions. Run `npm run build:android` on a machine with the Android SDK and Java 21; the debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Release

Pushing changes to the game or app sources on the default branch builds both apps and publishes the `.exe` and `.apk` to the same GitHub Release.
