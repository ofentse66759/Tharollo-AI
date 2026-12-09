import { createServer } from 'node:http';
import { consoleApi } from '../backend/analytics/console.mjs';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = await realpath(fileURLToPath(new URL('.', import.meta.url)));
const PORT = Number(process.env.PORT || process.argv[2] || 4176);
const HOST = process.env.HOST || '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function insideFrontend(file) {
  const path = relative(WEB, file);
  return path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (await consoleApi(req,res,url.pathname)) return;
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(410, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify({error:'This preview uses fictional browser data. Research datasets are reserved for offline model work and testing.'}));
    return;
  }
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, {Allow:'GET, HEAD'}).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end('Invalid path');
    return;
  }

  try {
    const portalPage = /^\/(?:student(?:\/(?:report|concerns|help))?|management(?:\/(?:cases|plans))?|src(?:\/themes)?|collaborators(?:\/planning)?)\/?$/.test(pathname);
    const consolePage = /^\/admin(?:\/(?:cases|report|track|insights|evidence|awareness))?\/?$/.test(pathname);
    const requested = resolve(WEB, '.' + (consolePage ? '/console.html' : pathname === '/' || portalPage ? '/index.html' : pathname));
    if (!insideFrontend(requested)) throw new Error('Outside frontend');
    const file = await realpath(requested);
    if (!insideFrontend(file) || !(await stat(file)).isFile()) throw new Error('Not a frontend file');
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404).end('Not found');
  }
});
server.listen(PORT, HOST, () => console.log(`Tharollo AI demo ready at http://localhost:${PORT}`));
