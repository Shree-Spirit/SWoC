import http from 'node:http';
import { loadEnv } from 'vite';
import { currentUser, logout, requestCode, verifyCode } from './auth.js';

Object.assign(process.env, loadEnv('development', process.cwd(), ''));

const handlers = {
  'request-code': requestCode,
  'verify-code': verifyCode,
  me: currentUser,
  logout,
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const operation = url.pathname === '/api/auth' ? url.searchParams.get('operation') : url.pathname.replace('/api/auth/', '');
  const handler = handlers[operation];
  if (!handler) { res.writeHead(404); res.end('Not found'); return; }

  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 8192) { res.writeHead(413); res.end('Request too large'); return; }
  }
  try { req.body = raw ? JSON.parse(raw) : {}; }
  catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Request body must be valid JSON.' })); return; }

  let status = 200;
  let payload;
  const response = {
    setHeader: (name, value) => res.setHeader(name, value),
    status: (code) => { status = code; return response; },
    json: (data) => { payload = data; res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(payload)); },
  };
  try { await handler(req, response); }
  catch (error) { console.error(error); if (!res.headersSent) { res.writeHead(500); res.end('Unexpected server error'); } }
});

server.listen(3001, () => console.log('Local auth API listening on http://localhost:3001'));
