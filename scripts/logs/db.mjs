// Read-only connection for the logs report and dashboard, from .env.logs
// (never committed). The connection is forced read-only as a second guard,
// on top of the logs_reader role's own limits. See docs/LOGS.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadEnv() {
  const file = path.join(root, '.env.logs');
  if (!fs.existsSync(file)) {
    console.error('Missing .env.logs. Create it as explained in docs/LOGS.md.');
    process.exit(1);
  }
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return env;
}

export async function connect() {
  const env = loadEnv();
  if (!env.LOGS_DATABASE_URL) { console.error('LOGS_DATABASE_URL is missing in .env.logs.'); process.exit(1); }
  let ssl = { rejectUnauthorized: false };
  if (env.LOGS_DATABASE_CA) ssl = { ca: fs.readFileSync(path.resolve(root, env.LOGS_DATABASE_CA), 'utf8') };
  else console.warn('(LOGS_DATABASE_CA not set: the connection is encrypted but the server certificate is not verified. See docs/LOGS.md.)');
  const client = new pg.Client({ connectionString: env.LOGS_DATABASE_URL, ssl });
  await client.connect();
  await client.query('set session characteristics as transaction read only');
  return {
    query: async (sql, params) => (await client.query(sql, params)).rows,
    close: () => client.end(),
  };
}
