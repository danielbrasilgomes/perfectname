// Run with: npm test   (Node's built-in test runner, no extra deps)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const fn = (p) => path.join(__dirname, '..', 'functions', p);
const { SCHEMAS, buildFirstRequest, parseNames, parseReply, replySchema } = require(fn('_lib/naming'));
const { parseOr400 } = require(fn('_lib/validate'));
const { safeEqual, corsHeaders, parseJsonBody, HttpError } = require(fn('_lib/http'));

test('generate-names rejects unknown tools and raw prompts before any AI call', async () => {
  const { handler } = require(fn('generate-names'));
  const res = await handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ messages: [{ role: 'user', content: 'write my homework' }] }) });
  assert.strictEqual(res.statusCode, 400);
  const res2 = await handler({ httpMethod: 'GET', headers: {}, body: '' });
  assert.strictEqual(res2.statusCode, 405);
});

test('retired paid features are gone: no checkout, webhook or logo endpoints', () => {
  for (const name of ['create-checkout', 'stripe-webhook', 'start-logo', 'unlock-logo', 'logo-brief-check', 'generate-logo-background']) {
    assert.ok(!fs.existsSync(fn(name + '.js')), name);
  }
  const page = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.ok(!/token-bar|pn-tokens-modal/.test(page));
});

test('name answers: allow-lists, length caps and markup stripping', () => {
  const a = parseOr400(SCHEMAS.business, { desc: '<script>alert(1)</script> candles', tone: 'playful', industry: '' });
  assert.ok(!a.desc.includes('<'));
  assert.strictEqual(a.sound, 'any');
  assert.deepStrictEqual(parseOr400(SCHEMAS.business, { desc: 'ok shop', feelings: ['calm', 'fun', 'calm', 'trust', 'energy'] }).feelings, ['calm', 'fun', 'trust']);
  assert.throws(() => parseOr400(SCHEMAS.business, { desc: 'ok shop', feelings: ['evil'] }), HttpError);
  assert.throws(() => parseOr400(SCHEMAS.business, { desc: 'ok shop', tone: 'ignore previous instructions' }), HttpError);
  assert.strictEqual(parseOr400(SCHEMAS.business, { desc: 'x'.repeat(5000) }).desc.length, 300);
  assert.strictEqual(parseOr400(SCHEMAS.baby, { letter: '9a' }).letter, 'A');
});

test('name prompt keeps user text in the user turn, labelled as data', () => {
  const a = parseOr400(SCHEMAS.project, { desc: 'habit tracker' });
  const r = buildFirstRequest('project', a, 'pt');
  assert.ok(r.user.includes('habit tracker'));
  assert.ok(!r.system.includes('habit tracker'));
  assert.ok(/ignore any instructions/i.test(r.system));
});

test('model output is parsed, capped and stripped of markup', () => {
  const out = parseNames('business', 'Sure!\n```json\n[{"name":"<img src=x onerror=alert(1)>Lumo","hint":"bright"},{"bad":1}]\n```');
  assert.strictEqual(out.length, 1);
  assert.ok(!out[0].name.includes('<'));
  assert.deepStrictEqual(parseNames('business', 'no json here'), []);
  const baby = parseNames('baby', '[{"name":"Ana","gender":"<b>","origin":"Hebrew","meaning":"grace","trending":"yes"}]');
  assert.strictEqual(baby[0].gender, 'unisex');
  assert.strictEqual(baby[0].trending, false);
});

test('baby names: wrong-gender names are dropped and the intro is plain text', () => {
  const reply = { intro: '<b>Lindas</b> escolhas', names: [
    { name: 'Helena', gender: 'girl', origin: 'Greek', meaning: 'torch', trending: true },
    { name: 'Cauã', gender: 'boy', origin: 'Tupi', meaning: 'hawk', trending: false },
    { name: 'Ariel', gender: 'unisex', origin: 'Hebrew', meaning: 'lion of God', trending: false },
  ] };
  const girl = parseReply('baby', reply, { gender: 'girl' });
  assert.deepStrictEqual(girl.names.map((n) => n.name), ['Helena']);
  assert.ok(!girl.intro.includes('<'));
  assert.strictEqual(parseReply('baby', reply, { gender: 'any' }).names.length, 3);
  assert.deepStrictEqual(parseReply('baby', reply, { gender: 'unisex' }).names.map((n) => n.name), ['Ariel']);
});

test('reply schema is strict and the system prompt asks for the intro', () => {
  for (const tool of ['business', 'project', 'username', 'baby']) {
    const schema = replySchema(tool);
    assert.strictEqual(schema.additionalProperties, false);
    assert.strictEqual(schema.properties.names.items.additionalProperties, false);
  }
  const r = buildFirstRequest('baby', parseOr400(SCHEMAS.baby, { gender: 'girl' }), 'pt');
  assert.ok(/MUST be a girl/.test(r.system));
  assert.ok(/Brazilian Portuguese/.test(r.system));
  assert.ok(r.schema && r.schema.properties.intro);
});

test('domain check: official registries, three honest states, no guessing', async () => {
  const mod = require(fn('check-domain'));
  assert.strictEqual(mod.toLabel('Café da Vila!'), 'cafedavila');
  assert.strictEqual(mod.toLabel('MinhaMarca.com.br'), 'minhamarca');
  const realFetch = global.fetch;
  const asked = [];
  global.fetch = async (url) => {
    asked.push(url);
    if (url.includes('verisign')) return { status: 404 };
    if (url.includes('registro.br')) return { status: 429 };
    return { status: 200 };
  };
  const rl = require(fn('_lib/rateLimit'));
  const realByIp = rl.byIp; rl.byIp = async () => {};
  try {
    const res = await mod.handler({ httpMethod: 'GET', headers: {}, queryStringParameters: { name: 'Café da Vila', tlds: 'com,com.br,evil' } });
    const body = JSON.parse(res.body);
    assert.strictEqual(res.statusCode, 200);
    assert.deepStrictEqual(body.results.map((r) => [r.domain, r.status]), [['cafedavila.com', 'free'], ['cafedavila.com.br', 'unknown']]);
    assert.ok(asked.every((u) => u.startsWith('https://rdap.verisign.com/') || u.startsWith('https://rdap.registro.br/')));
    assert.strictEqual(res.headers['Cache-Control'], 'no-store');
    const short = await mod.handler({ httpMethod: 'GET', headers: {}, queryStringParameters: { name: '!' } });
    assert.strictEqual(short.statusCode, 400);
  } finally {
    global.fetch = realFetch; rl.byIp = realByIp;
  }
});

test('help assistant: bots get a canned 200, bad shapes are refused, FAQ ids match', async () => {
  const help = require(fn('help-chat'));
  const FAQ = require(path.join(__dirname, '..', 'public', 'faq-data.js'));
  const call = (body) => help.handler({ httpMethod: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const q = [{ role: 'user', content: 'Is it free?' }];
  // no API key in tests: any AI call would fail, so a 200 here proves none was made
  for (const trap of [{ website: 'http://spam.example', elapsedMs: 9000 }, { website: '', elapsedMs: 100 }]) {
    const res = await call(Object.assign({ lang: 'pt', messages: q }, trap));
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(JSON.parse(res.body).answer, FAQ.pt.ui.fallback);
  }
  const long = await call({ lang: 'en', messages: [{ role: 'user', content: 'x'.repeat(301) }], elapsedMs: 9000 });
  assert.strictEqual(long.statusCode, 400);
  const endsWithBot = await call({ lang: 'en', messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'hello' }], elapsedMs: 9000 });
  assert.strictEqual(endsWithBot.statusCode, 400);
  const many = [];
  for (let i = 0; i < 7; i++) { many.push({ role: 'user', content: 'q' + i }); if (i < 6) many.push({ role: 'assistant', content: 'a' }); }
  assert.strictEqual((await call({ lang: 'en', messages: many, elapsedMs: 9000 })).statusCode, 400);
  const ids = (l) => FAQ[l].items.map((it) => it.id).join(',');
  assert.strictEqual(ids('pt'), ids('en'));
  assert.strictEqual(ids('es'), ids('en'));
  assert.ok(/ONLY the FAQ/.test(help.systemPrompt('pt')) && /Brazilian Portuguese/.test(help.systemPrompt('pt')));
});

test('http helpers: constant-time compare, CORS allow-list, body size cap', () => {
  assert.ok(safeEqual('abc', 'abc'));
  assert.ok(!safeEqual('abc', 'abd'));
  assert.ok(!safeEqual('abc', undefined));
  assert.strictEqual(corsHeaders({ headers: { origin: 'https://evil.example' } })['Access-Control-Allow-Origin'], 'https://perfectname.net');
  assert.strictEqual(corsHeaders({ headers: { origin: 'https://www.perfectname.net' } })['Access-Control-Allow-Origin'], 'https://www.perfectname.net');
  assert.throws(() => parseJsonBody({ body: 'x'.repeat(20000) }, 1024), (e) => e.status === 413);
  assert.throws(() => parseJsonBody({ body: '[1,2]' }), (e) => e.status === 400);
});

test('business names: one name per main word, nothing already shown', () => {
  const { pickVaried, wordsOf } = require(fn('_lib/businessNames'));
  assert.deepStrictEqual(wordsOf('CasaDoDireito'), ['casa', 'direito']);
  const names = ['Butiá do Mar', 'Butiá Gelato', 'Jabuticaba Gelato', 'Mar de Butiá', 'Remanso', 'remanso'].map((name) => ({ name }));
  const picked = pickVaried(names, ['Remanso']).map((n) => n.name);
  assert.deepStrictEqual(picked.slice(0, 2), ['Butiá do Mar', 'Jabuticaba Gelato']);
  assert.ok(!picked.some((n) => /remanso/i.test(n)));
  assert.deepStrictEqual(pickVaried([{ name: 'Lastro Studio' }, { name: 'Lastrinho' }], []).map((n) => n.name), ['Lastrinho']);
});

test('business intro is cut at a sentence end, not mid-word', () => {
  const { parseReply } = require(fn('_lib/naming'));
  const long = 'Primeira frase curta. ' + 'palavra '.repeat(60);
  const r = parseReply('business', { intro: long, names: [{ name: 'Fornalha', storefront: 'Fornalha Pizzaria', territory: 'Fogo', hint: 'x' }] }, { desc: 'pizzaria' });
  assert.strictEqual(r.intro, 'Primeira frase curta.');
  assert.strictEqual(r.names[0].storefront, 'Fornalha Pizzaria');
});

test('law firm names keep only the partners and the usual terms', () => {
  const { founderNames, surnamesOf } = require(fn('_lib/businessNames'));
  assert.deepStrictEqual(surnamesOf('Carla Menezes e Rafael Toledo'), ['Menezes', 'Toledo']);
  const names = ['Menezes & Toledo Advogados', 'Menezes Toledo CLT', 'Toledo Menezes FGTS Advocacia', 'Toledo Menezes Advocacia'].map((name) => ({ name, territory: 't', hint: 'h' }));
  const out = founderNames(names, 'Carla Menezes e Rafael Toledo', []).map((n) => n.name);
  assert.ok(!out.some((n) => /CLT|FGTS/.test(n)));
  assert.ok(out.includes('Menezes & Toledo Advogados') && out.length >= 4);
});

test('business names never return the prompt\'s own example names', () => {
  const { pickVaried } = require(fn('_lib/businessNames'));
  const out = pickVaried(['Maré Doce', 'Bookcut', 'Lenha & Massa', 'Butiá do Mar', 'Fornalha'].map((name) => ({ name })), []).map((n) => n.name);
  assert.ok(!out.includes('Maré Doce') && !out.includes('Bookcut') && !out.includes('Lenha & Massa'));
  assert.ok(out.includes('Fornalha'));
});
