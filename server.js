const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');

const host = '127.0.0.1';
const ports = [4174, 4175, 4176, 4177];
const files = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/script.js', 'script.js'],
  ['/style.css', 'style.css'],
  ['/questions.json', 'questions.json'],
  ['/questions-extra.json', 'questions-extra.json'],
  ['/assets/bgm/SunsetWalk.ogg', 'assets/bgm/SunsetWalk.ogg']
]);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg'
};

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const fileName = files.get(new URL(request.url, `http://${host}`).pathname);
  if (!fileName) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }

  const filePath = path.join(__dirname, fileName);
  fs.readFile(filePath, (error, contents) => {
    if (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Could not read game file');
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(fileName)],
      'Cache-Control': 'no-store'
    });
    response.end(request.method === 'HEAD' ? undefined : contents);
  });
});

function listenOnAvailablePort(index = 0) {
  if (index >= ports.length) {
    console.error('Не удалось запустить игру: порты 4174–4177 заняты. Закройте другой локальный сервер и попробуйте снова.');
    process.exitCode = 1;
    return;
  }

  const port = ports[index];
  const onListening = () => {
    const url = `http://${host}:${port}/`;
    console.log(`Игра открыта: ${url}`);
    if (process.platform === 'win32') execFile('cmd.exe', ['/c', 'start', '', url], () => {});
  };
  const onError = (error) => {
    if (error.code === 'EADDRINUSE') {
      console.log(`Порт ${port} занят; пробую следующий.`);
      server.removeListener('listening', onListening);
      server.removeListener('error', onError);
      listenOnAvailablePort(index + 1);
      return;
    }
    console.error('Не удалось запустить локальный сервер:', error.message);
    process.exitCode = 1;
  };

  server.once('listening', onListening);
  server.on('error', onError);
  server.listen(port, host);
}

listenOnAvailablePort();
