// Usage and security logging from the functions into Supabase (see
// supabase/migrations/*_usage_and_security_logs.sql). Logging must never
// break or slow a request: errors are swallowed and each write waits at most
// 1.5 s. Page visits and HTTP errors are logged by netlify/edge-functions/logger.js.
const { getAdmin } = require('./supabase');
const { clientIp, header } = require('./http');
const { hashIp } = require('./rateLimit');

async function quiet(run) {
  try {
    await Promise.race([Promise.resolve().then(run), new Promise((r) => setTimeout(r, 1500))]);
  } catch (e) { /* logging is best-effort */ }
}

/** count([['service', 'names:business'], ['service-lang', 'pt']]) */
function count(pairs) {
  const items = pairs.map(([kind, key]) => ({ kind, key: String(key) }));
  return quiet(() => getAdmin().rpc('log_counts', { p_items: items }));
}

/** A suspicious request seen by a function (e.g. the honeypot). */
function security(event, kind) {
  return quiet(() => getAdmin().rpc('log_security', {
    p_ip_hash: hashIp(clientIp(event)),
    p_kind: kind,
    p_status: 200,
    p_method: event.httpMethod,
    p_path: (event.path || '').slice(0, 200),
    p_user_agent: (header(event, 'user-agent') || '').slice(0, 200),
    p_country: header(event, 'x-country') || null,
  }));
}

module.exports = { count, security };
