// npm run logs:dashboard  ->  http://127.0.0.1:4777
// Local-only dashboard: listens on 127.0.0.1 (never on the network), reads
// Supabase with the read-only connection in .env.logs, and serves one page.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from './db.mjs';
import { collect } from './queries.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.LOGS_PORT || 4777);
const db = await connect();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  // Only answer requests addressed to this machine (blocks DNS-rebinding tricks).
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || '')) { res.writeHead(403); return res.end(); }
  try {
    if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(path.join(here, 'dashboard.html')));
    }
    if (url.pathname === '/data') {
      const data = await collect(db.query, Number(url.searchParams.get('days')) || 7);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify(data));
    }
    res.writeHead(404); res.end();
  } catch (e) {
    console.error(e.message);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Query failed: see the terminal.' }));
  }
});
server.listen(PORT, '127.0.0.1', () => console.log('PerfectName logs dashboard: http://127.0.0.1:' + PORT + '  (Ctrl+C to stop)'));
process.on('SIGINT', async () => { await db.close(); process.exit(0); });
