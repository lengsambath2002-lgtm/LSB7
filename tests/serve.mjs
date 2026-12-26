// Serves the finished Vercel build the way Vercel does: files first, then the function.
// Bugs such as blank 404 pages only show up here, not in `npm run dev`.
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { posts, projects, select } from './data.mjs';

const SITE = 4398, DATABASE = 5998;
process.env.SUPABASE_URL = `http://127.0.0.1:${DATABASE}`;
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-key';

http.createServer((req, res) => {
  const url = new URL(req.url, process.env.SUPABASE_URL);
  const rows = { '/rest/v1/posts': posts, '/rest/v1/projects': projects }[url.pathname];
  res.writeHead(rows ? 200 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(rows ? select(rows, url.searchParams) : {}));
}).listen(DATABASE, '127.0.0.1');

const output = path.resolve('.vercel/output');
const config = JSON.parse(await readFile(path.join(output, 'functions/_render.func/.vc-config.json'), 'utf8'));
const { default: site } = await import(pathToFileURL(path.join(output, 'functions/_render.func', config.handler)).href);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain' };

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${SITE}`);
    const file = path.join(output, 'static', decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
    const found = file.startsWith(path.join(output, 'static')) && (await readFile(file).catch(() => null));
    if (found) return res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(found);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const answer = await site.fetch(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
    res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end();
  }
}).listen(SITE, '127.0.0.1', () => console.log(`Test site: http://127.0.0.1:${SITE}`));
