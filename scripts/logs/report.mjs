// npm run logs:report [-- --days 7] [-- --json]
// Prints a plain-text summary of usage and suspicious traffic from Supabase,
// using the read-only connection in .env.logs.
import { connect } from './db.mjs';
import { collect } from './queries.mjs';

const args = process.argv.slice(2);
const days = Number((args[args.indexOf('--days') + 1]) || 7) || 7;

export function formatReport(r) {
  const out = [];
  const line = (s = '') => out.push(s);
  const table = (title, rows, key = 'key', val = 'hits') => {
    line(title);
    if (!rows.length) { line('  (nothing)'); line(); return; }
    const w = Math.max(...rows.map((x) => String(x[key]).length), 4);
    rows.forEach((x) => line('  ' + String(x[key]).padEnd(w) + '  ' + String(x[val]).padStart(7)));
    line();
  };
  line(`PerfectName logs: last ${r.days} day(s)  (generated ${r.generatedAt.slice(0, 16).replace('T', ' ')} UTC)`);
  line('='.repeat(72));
  const t = r.totals;
  line(`Visits (people) ${t.visits}   bots/crawlers ${t.botVisits}   services used ${t.servicesUsed}   sign-ups ${t.signups}`);
  line(`Security events ${t.security}   (not stored in detail because of the per-IP cap: ${t.securityCapped})`);
  line();
  line('Per day (UTC)            people     bots  security');
  r.visitsByDay.forEach((x) => line('  ' + x.day.padEnd(20) + String(x.visits).padStart(8) + String(x.bots).padStart(9) + String(x.security).padStart(10)));
  line();
  table('Pages', r.pages);
  table('Countries', r.countries);
  table('Languages (browser)', r.langs);
  table('Devices', r.devices);
  table('Services used', r.services);
  table('Service language', r.serviceLangs);
  table('API answers (endpoint status)', r.api);
  table('Old URLs redirected (301)', r.redirects);
  table('Security events by kind', r.securityByKind);
  line('Top suspicious IPs (hashed)');
  if (!r.topIps.length) line('  (nothing)');
  r.topIps.forEach((x) => line(`  ${x.ip_hash.slice(0, 12)}  ${String(x.events).padStart(4)} events  ${x.country || '??'}  last ${x.last_seen}  [${x.kinds}]  ${(x.paths || []).join(' ')}`));
  line();
  line('Top suspicious paths');
  if (!r.topPaths.length) line('  (nothing)');
  r.topPaths.forEach((x) => line(`  ${String(x.events).padStart(5)}  ${x.kind.padEnd(13)} ${x.path}`));
  line();
  table('Sign-ups per day', r.signups, 'day', 'signups');
  return out.join('\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('report.mjs')) {
  const db = await connect();
  try {
    const r = await collect(db.query, days);
    console.log(args.includes('--json') ? JSON.stringify(r, null, 2) : formatReport(r));
  } finally {
    await db.close();
  }
}
