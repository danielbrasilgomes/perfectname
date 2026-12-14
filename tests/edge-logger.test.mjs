// The edge logger's classification: what each request turns into.
import test from 'node:test';
import assert from 'node:assert';

globalThis.Netlify = { env: { get: () => undefined } };
const { classify } = await import('../netlify/edge-functions/logger.js');
const base = { method: 'GET', status: 200, ua: 'Mozilla/5.0 (iPhone)', lang: 'pt-BR,pt;q=0.9', country: 'BR', contentType: 'text/html' };
const c = (o) => classify(Object.assign({}, base, o));

test('edge logger: visits are counted, scanners and errors become security events', () => {
  assert.deepStrictEqual(c({ path: '/' }).counts.map((x) => x.kind + ':' + x.key), ['visit:/', 'country:BR', 'lang:pt', 'device:mobile']);
  assert.deepStrictEqual(c({ path: '/', ua: 'Googlebot/2.1' }).counts, [{ kind: 'visit-bot', key: '/' }]);
  assert.strictEqual(c({ path: '/wp-admin/setup.php', status: 404 }).security, 'probe');
  assert.strictEqual(c({ path: '/.env', status: 404 }).security, 'probe');
  assert.strictEqual(c({ path: '/nope', status: 404 }).security, 'not-found');
  assert.deepStrictEqual(c({ path: '/pricing', status: 301, contentType: '' }).counts, [{ kind: 'redirect', key: '/pricing' }]);
  const limited = c({ path: '/api/generate-names', method: 'POST', status: 429, contentType: 'application/json' });
  assert.strictEqual(limited.security, 'rate-limited');
  assert.deepStrictEqual(limited.counts, [{ kind: 'api', key: 'generate-names 429' }]);
  assert.strictEqual(c({ path: '/faq' }).security, null);
});

test('edge logger: passes the response through and writes to Supabase after it', async () => {
  const env = { SUPABASE_URL: 'https://db.example', SUPABASE_SERVICE_KEY: 'k', RATE_LIMIT_SALT: 's' };
  globalThis.Netlify = { env: { get: (n) => env[n] } };
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return new Response('null'); };
  try {
    const { default: handler } = await import('../netlify/edge-functions/logger.js?run');
    const pending = [];
    const context = { ip: '203.0.113.9', geo: { country: { code: 'NL' } }, waitUntil: (p) => pending.push(p),
      next: async () => new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } }) };
    const res = await handler(new Request('https://perfectname.net/.env', { headers: { 'user-agent': 'curl/8' } }), context);
    assert.strictEqual(res.status, 404);
    await Promise.all(pending);
    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0].url, 'https://db.example/rest/v1/rpc/log_security');
    const b = calls[0].body;
    assert.strictEqual(b.p_kind, 'probe');
    assert.strictEqual(b.p_country, 'NL');
    assert.match(b.p_ip_hash, /^[0-9a-f]{32}$/);
    assert.ok(!JSON.stringify(b).includes('203.0.113.9'), 'raw IP never sent');
    // same hash as the rate limiter (functions/_lib/rateLimit.js)
    const { createHash } = await import('node:crypto');
    assert.strictEqual(b.p_ip_hash, createHash('sha256').update('s:203.0.113.9').digest('hex').slice(0, 32));
  } finally {
    globalThis.fetch = realFetch;
  }
});
