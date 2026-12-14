// Edge logger: runs in front of every page and API call (not static assets),
// lets the request through untouched, and records it in Supabase after the
// answer is sent (see supabase/migrations/*_usage_and_security_logs.sql).
//
//   normal visits  -> hourly counters: page, country, language, device
//   API calls      -> hourly counters: endpoint + status
//   301 redirects  -> hourly counters: old URL
//   404/403/429, scanner probes (/wp-admin, /.env…) -> security events,
//                     with the IP hashed exactly like the rate limiter does
//
// If anything here fails, the site is not affected (onError: "bypass", and
// every write is fire-and-forget).

const PROBE = /(^|\/)(wp-admin|wp-login\.php|wp-content|wp-includes|wp-json|xmlrpc\.php|\.env|\.git|\.svn|\.aws|\.ssh|\.htaccess|\.htpasswd|\.ds_store|phpmyadmin|pma|adminer|admin\.php|config\.php|setup\.php|install\.php|server-status|cgi-bin|vendor|phpunit|actuator|\.well-known\/security\.txt\.bak|backup|dump|db\.sql|\.sql|\.bak|\.zip|\.tar|shell|eval-stdin)(\/|$|\.|-)/i;
const BOT_UA = /bot|crawl|spider|slurp|curl|wget|python|httpclient|http-client|go-http|java\/|okhttp|axios|node-fetch|headless|scrapy|libwww|facebookexternalhit|preview/i;
const MOBILE_UA = /mobile|android|iphone|ipad/i;
const PAGES = new Set(['/', '/faq', '/privacy', '/terms', '/contact', '/about']);

/** Which records one request produces. Exported for the tests. */
export function classify({ method, path, status, ua, lang, country, contentType }) {
  const counts = [];
  let security = null;
  const isApi = path.startsWith('/api/');
  if (PROBE.test(path)) security = 'probe';
  else if (status === 404) security = 'not-found';
  else if (status === 403) security = 'forbidden';
  else if (status === 429) security = 'rate-limited';
  else if (!['GET', 'HEAD', 'POST', 'OPTIONS'].includes(method)) security = 'odd-method';

  if (isApi) {
    counts.push({ kind: 'api', key: path.slice(5, 40) + ' ' + status });
  } else if (status === 301 || status === 302) {
    counts.push({ kind: 'redirect', key: path.slice(0, 120) });
  } else if (status === 200 && method === 'GET' && /text\/html/.test(contentType || '')) {
    const page = path.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
    if (BOT_UA.test(ua || '')) {
      counts.push({ kind: 'visit-bot', key: PAGES.has(page) ? page : 'other' });
    } else {
      counts.push({ kind: 'visit', key: PAGES.has(page) ? page : 'other' });
      counts.push({ kind: 'country', key: (country || '??').slice(0, 2).toUpperCase() });
      counts.push({ kind: 'lang', key: (String(lang || '').toLowerCase().match(/^[a-z]{2}/) || ['??'])[0] });
      counts.push({ kind: 'device', key: MOBILE_UA.test(ua || '') ? 'mobile' : 'desktop' });
    }
  }
  return { counts, security };
}

async function hashIp(ip, salt) {
  const data = new TextEncoder().encode(salt + ':' + ip);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function rpc(fn, body) {
  const url = Netlify.env.get('SUPABASE_URL');
  const key = Netlify.env.get('SUPABASE_SERVICE_KEY');
  if (!url || !key) return;
  await fetch(url + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(3000),
  });
}

async function record(request, context, response) {
  const url = new URL(request.url);
  const ua = request.headers.get('user-agent') || '';
  const country = context.geo && context.geo.country && context.geo.country.code;
  const { counts, security } = classify({
    method: request.method,
    path: url.pathname,
    status: response.status,
    ua,
    lang: request.headers.get('accept-language'),
    country,
    contentType: response.headers.get('content-type'),
  });
  const jobs = [];
  if (counts.length) jobs.push(rpc('log_counts', { p_items: counts }));
  if (security) {
    const salt = Netlify.env.get('RATE_LIMIT_SALT') || 'perfectname';
    jobs.push(hashIp(context.ip || 'unknown', salt).then((ipHash) => rpc('log_security', {
      p_ip_hash: ipHash, p_kind: security, p_status: response.status, p_method: request.method,
      p_path: url.pathname, p_user_agent: ua, p_country: country || null,
    })));
  }
  await Promise.allSettled(jobs);
}

export default async (request, context) => {
  const response = await context.next();
  try {
    const job = record(request, context, response).catch(() => {});
    if (typeof context.waitUntil === 'function') context.waitUntil(job);
    else await job;
  } catch (e) { /* logging never breaks the site */ }
  return response;
};

export const config = {
  path: '/*',
  excludedPath: [
    '/*.css', '/*.js', '/*.svg', '/*.png', '/*.jpg', '/*.jpeg', '/*.webp', '/*.ico', '/*.woff', '/*.woff2',
    '/robots.txt', '/sitemap.xml', '/ads.txt', '/api/get-config',
  ],
  onError: 'bypass',
};
