// Shared HTTP helpers for every Netlify Function.
//
// Goals:
//   - one place for CORS (allow-list instead of "*"),
//   - one place for JSON body parsing with a size cap,
//   - generic error responses: details go to the function log, never to
//     the browser (no stack traces, no provider error payloads).
const crypto = require('crypto');

const DEFAULT_ORIGINS = 'https://perfectname.net,https://www.perfectname.net';

function allowedOrigins() {
  const list = (process.env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
    .split(',').map((s) => s.trim()).filter(Boolean);
  // `netlify dev` sets CONTEXT=dev — allow the local dev server too.
  if (process.env.CONTEXT === 'dev' || process.env.NETLIFY_DEV === 'true') {
    list.push('http://localhost:8888');
  }
  return list;
}

function header(event, name) {
  const h = (event && event.headers) || {};
  return h[name] || h[name.toLowerCase()] || null;
}

function corsHeaders(event) {
  const origins = allowedOrigins();
  const origin = header(event, 'origin');
  return {
    'Access-Control-Allow-Origin': origin && origins.includes(origin) ? origin : origins[0],
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  };
}

class HttpError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} publicMessage message safe to show to the end user
   * @param {object} [extra] extra JSON fields (e.g. { code: 'NO_TOKENS' })
   */
  constructor(status, publicMessage, extra) {
    super(publicMessage);
    this.status = status;
    this.publicMessage = publicMessage;
    this.extra = extra || {};
  }
}

function json(event, status, body, extraHeaders) {
  return {
    statusCode: status,
    headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, corsHeaders(event), extraHeaders || {}),
    body: JSON.stringify(body),
  };
}

function rawBody(event) {
  if (!event.body) return '';
  return event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
}

function parseJsonBody(event, maxBytes) {
  const limit = maxBytes || 16 * 1024;
  const raw = rawBody(event);
  if (Buffer.byteLength(raw, 'utf8') > limit) throw new HttpError(413, 'Request too large.');
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    return parsed;
  } catch (e) {
    throw new HttpError(400, 'Invalid request.');
  }
}

// Netlify puts the real client IP here; x-forwarded-for is the fallback.
function clientIp(event) {
  return header(event, 'x-nf-client-connection-ip')
    || (header(event, 'x-forwarded-for') || '').split(',')[0].trim()
    || 'unknown';
}

// Constant-time string comparison for secrets (admin key, internal key).
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb) && a.length === b.length;
}

/**
 * Wraps a handler with: OPTIONS preflight, method allow-list, and a
 * catch-all that turns any unexpected error into a generic 500.
 */
function withHandler(methods, fn) {
  return async function (event, context) {
    if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: corsHeaders(event), body: '' };
    if (!methods.includes(event.httpMethod)) return json(event, 405, { error: 'Method not allowed.' });
    try {
      return await fn(event, context);
    } catch (err) {
      if (err instanceof HttpError) {
        return json(event, err.status, Object.assign({ error: err.publicMessage }, err.extra));
      }
      const ref = crypto.randomBytes(4).toString('hex');
      console.error('[' + ref + '] unhandled error:', err && err.stack ? err.stack : err);
      return json(event, 500, { error: 'Something went wrong. Please try again.', ref: ref });
    }
  };
}

module.exports = { HttpError, json, corsHeaders, parseJsonBody, rawBody, clientIp, header, safeEqual, withHandler, allowedOrigins };
