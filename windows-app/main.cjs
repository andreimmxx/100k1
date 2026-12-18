'use strict';

const { app, BrowserWindow, session } = require('electron');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg',
};
const allowedFiles = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/script.js', 'script.js'],
  ['/style.css', 'style.css'],
  ['/questions.json', 'questions.json'],
  ['/questions-extra.json', 'questions-extra.json'],
  ['/assets/bgm/SunsetWalk.ogg', 'assets/bgm/SunsetWalk.ogg'],
]);

let localServer;
let gameOrigin;

function startLocalServer() {
  return new Promise((resolve, reject) => {
    localServer = http.createServer((request, response) => {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }

      let pathname;
      try { pathname = new URL(request.url, gameOrigin).pathname; }
      catch { response.writeHead(400).end('Bad request'); return; }

      const relativePath = allowedFiles.get(pathname);
      if (!relativePath) { response.writeHead(404).end('Not found'); return; }
      const filePath = path.join(app.getAppPath(), relativePath);
      fs.readFile(filePath, (error, contents) => {
        if (error) { response.writeHead(500).end('Could not load game files'); return; }
        response.writeHead(200, {
          'Content-Type': contentTypes[path.extname(filePath)] || 'application/octet-stream',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        response.end(request.method === 'HEAD' ? undefined : contents);
      });
    });

    localServer.once('error', reject);
    localServer.listen(0, '127.0.0.1', () => {
      localServer.removeListener('error', reject);
      gameOrigin = `http://127.0.0.1:${localServer.address().port}`;
      resolve(`${gameOrigin}/`);
    });
  });
}

function configureMicrophonePermission() {
  const defaultSession = session.defaultSession;
  defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const isGameWindow = webContents.getURL().startsWith(gameOrigin);
    const requestsAudio = details?.mediaTypes?.includes('audio');
    callback(isGameWindow && permission === 'media' && requestsAudio);
  });
  defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    const currentUrl = webContents?.getURL() || requestingOrigin;
    const isGameWindow = currentUrl.startsWith(gameOrigin) && requestingOrigin === gameOrigin;
    return isGameWindow && permission === 'media';
  });
}

async function createGameWindow() {
  const gameUrl = await startLocalServer();
  configureMicrophonePermission();

  const window = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 900,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#070b16',
    title: '100 к 1',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(gameOrigin)) event.preventDefault();
  });
  window.once('ready-to-show', () => window.show());
  await window.loadURL(gameUrl);
}

app.whenReady().then(createGameWindow).catch((error) => {
  console.error('Не удалось запустить игру:', error);
  app.quit();
});

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => localServer?.close());
