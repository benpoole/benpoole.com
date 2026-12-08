#!/usr/bin/env node
// Minimal local preview server for _site/ (behaves like a typical Apache/nginx setup:
// directories redirect to a trailing slash and serve index.html).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import site from '../site.config.js';

const root = path.resolve(import.meta.dirname, '..', site.outDir);
const port = Number(process.env.PORT) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.xml': 'application/xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.java': 'text/plain; charset=utf-8', '.lss': 'text/plain; charset=utf-8', '.zip': 'application/zip',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    let file = path.join(root, decodeURIComponent(pathname));
    if (!file.startsWith(root)) return res.writeHead(403).end();

    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) return res.writeHead(301, { Location: pathname + '/' }).end();
      file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) return res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');

    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () => console.log(`Serving ${site.outDir}/ at http://localhost:${port}/weblog/`));
