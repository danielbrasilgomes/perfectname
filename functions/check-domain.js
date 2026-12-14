// GET /api/check-domain?name=<brand name>&tlds=com,com.br
//
// Asks the official registries whether <name>.com and <name>.com.br are
// registered, through RDAP (the successor of WHOIS):
//   .com    -> Verisign, the .com registry
//   .com.br -> Registro.br, the .br registry
// 200 means the domain has an owner, 404 means nobody registered it. Anything
// else (timeout, rate limit, outage) is reported as "unknown", never guessed.
const { withHandler, json, HttpError } = require('./_lib/http');
const rateLimit = require('./_lib/rateLimit');
const logs = require('./_lib/logs');

const REGISTRIES = {
  com: (d) => 'https://rdap.verisign.com/com/v1/domain/' + d,
  'com.br': (d) => 'https://rdap.registro.br/domain/' + d,
};

/** "Café da Vila!" -> "cafedavila"; "minhamarca.com.br" -> "minhamarca". */
function toLabel(name) {
  return String(name || '')
    .trim().replace(/\.(com\.br|com|net|org|br)$/i, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '')
    .slice(0, 63);
}

async function lookup(tld, label) {
  const domain = label + '.' + tld;
  try {
    const res = await fetch(REGISTRIES[tld](domain), {
      headers: { Accept: 'application/rdap+json', 'User-Agent': 'PerfectName-DomainCheck' },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 404) return { domain, tld, status: 'free' };
    if (res.status === 200) return { domain, tld, status: 'taken' };
    console.error('rdap', tld, 'answered', res.status);
  } catch (e) {
    console.error('rdap', tld, 'failed:', e && e.name);
  }
  return { domain, tld, status: 'unknown' };
}

exports.handler = withHandler(['GET'], async (event) => {
  const q = event.queryStringParameters || {};
  const label = toLabel(q.name);
  if (label.length < 2) throw new HttpError(400, 'Name too short.');
  const tlds = String(q.tlds || 'com').split(',').filter((t) => REGISTRIES[t]).slice(0, 2);
  if (!tlds.length) throw new HttpError(400, 'Invalid request.');

  // Cheap endpoint: stays up if the rate-limit table is unreachable.
  await rateLimit.byIp(event, 'domain', 60, 600, true);

  const results = await Promise.all(tlds.map((t) => lookup(t, label)));
  await logs.count(results.map((r) => ['service', 'domain:' + r.tld + ':' + r.status]));
  // A short shared cache spares the registries repeated lookups of the same
  // name; "unknown" answers are not cached.
  const cache = results.some((r) => r.status === 'unknown') ? 'no-store' : 'public, max-age=300';
  return json(event, 200, { label, results }, { 'Cache-Control': cache });
});

exports.toLabel = toLabel;
