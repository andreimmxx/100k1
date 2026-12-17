# Windows app

`100k1.exe` is a self-contained Windows desktop app. It opens the game in its own window and includes the game files, music, and local web server. Node.js and a separate browser are not required on the computer running the app.

## Build

Install Node.js 24 or newer, then run `build-windows.ps1` in PowerShell. The executable is written to `windows-app/dist/100k1.exe`.

The portable executable can be launched directly. The in-app browser window provides game controls, voice input, and music volume settings. Microphone access is granted only to the game's local window.

## Release

Pushing changes to the game or this directory on the default branch starts the Windows build and publishes the executable as a GitHub Release. The release workflow needs GitHub Actions enabled and permission to write releases.

