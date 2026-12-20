'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const FILES = new Map([
  ['index.html', 'text/html; charset=utf-8'],
  ['audio.js', 'text/javascript; charset=utf-8'],
  ['psy.js', 'text/javascript; charset=utf-8'],
  ['soviet.js', 'text/javascript; charset=utf-8'],
  ['i18n.js', 'text/javascript; charset=utf-8'],
  ['fx.js', 'text/javascript; charset=utf-8'],
  ['title.js', 'text/javascript; charset=utf-8'],
  ['title.css', 'text/css; charset=utf-8'],
  ['assets/songlabs.webp', 'image/webp'],
  ['build/icon.png', 'image/png']
]);

http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  let filename;
  try {
    filename = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
  } catch (error) {
    response.writeHead(400).end('Bad request');
    return;
  }
  const contentType = FILES.get(filename);
  if (!contentType) {
    response.writeHead(404).end('Not found');
    return;
  }

  const filePath = path.join(ROOT, filename);
  const stream = fs.createReadStream(filePath);
  stream.on('error', error => {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    response.writeHead(500).end('Unable to read app file');
  });
  response.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store'
  });
  if (request.method === 'HEAD') {
    response.end();
    stream.destroy();
  } else {
    stream.pipe(response);
  }
}).listen(8080, '127.0.0.1', () => {
  console.log('Tetris-ify is available at http://127.0.0.1:8080/');
});
