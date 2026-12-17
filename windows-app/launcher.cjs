'use strict';

const http = require('node:http');
const { spawn } = require('node:child_process');
const { getAsset } = require('node:sea');

const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/script.js': ['script.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/questions.json': ['questions.json', 'application/json; charset=utf-8'],
};

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  const file = files[pathname];
  if (!file) {
    response.writeHead(404).end('Not found');
    return;
  }

  try {
    response.writeHead(200, {
      'Content-Type': file[1],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(getAsset(file[0], 'utf8'));
  } catch {
    response.writeHead(500).end('Unable to load game files');
  }
});

server.on('error', (error) => {
  console.error(`Не удалось запустить игру: ${error.message}`);
  process.exitCode = 1;
});

server.listen(0, '127.0.0.1', () => {
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/`;
  console.log('Игра «100 к 1» запущена.');
  console.log(`Адрес: ${url}`);
  console.log('Чтобы остановить игру, закройте это окно.');

  const browser = spawn('cmd.exe', ['/d', '/c', 'start', '', url], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  browser.on('error', (error) => console.error(`Не удалось открыть браузер: ${error.message}`));
  browser.unref();
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

