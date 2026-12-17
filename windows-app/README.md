# Windows app

`100k1.exe` is a self-contained Windows launcher for the game. It includes the game files and a small local web server, then opens the game in the default browser. Node.js is not required on the computer running the app.

## Build

Install Node.js 26 or newer, then run `build-windows.ps1` in PowerShell. The executable is written to `windows-app/dist/100k1.exe`.

The app uses the browser for the game interface and voice input. Keep the console window open while playing; closing it stops the local server.

## Release

Pushing changes to the game or this directory on the default branch starts the Windows build and publishes the executable as a GitHub Release. The release workflow needs GitHub Actions enabled and permission to write releases.

