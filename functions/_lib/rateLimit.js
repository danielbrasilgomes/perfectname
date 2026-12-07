// Fixed-window rate limiting backed by Postgres (see the `rate_limit_hit`
// function in supabase/migrations). In-memory counters don't work on
// serverless — every cold start would reset them — so the counter lives in
// the database and is shared by every function instance.
//
// IPs are never stored in clear text: they are hashed with a server-side
// salt before being used as a key.
const crypto = require('crypto');
const { getAdmin } = require('./supabase');
const { HttpError, clientIp } = require('./http');

function hashIp(ip) {
  const salt = process.env.RATE_LIMIT_SALT || 'perfectname';
  return crypto.createHash('sha256').update(salt + ':' + ip).digest('hex').slice(0, 32);
}

/**
 * Throws HttpError(429) when `key` went over `max` hits within `windowSeconds`.
 * failOpen=true lets cheap endpoints keep working if the DB is unreachable;
 * anything that costs money (AI, image generation) fails closed.
 */
async function hit(key, max, windowSeconds, failOpen) {
  const { data, error } = await getAdmin().rpc('rate_limit_hit', {
    p_key: key, p_max: max, p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error('rate_limit_hit failed:', error.message);
    if (failOpen) return;
    throw new HttpError(503, 'Service temporarily unavailable. Please try again shortly.');
  }
  if (data === false) {
    throw new HttpError(429, 'Too many requests. Please wait a moment and try again.', { code: 'RATE_LIMITED' });
  }
}

/** Limit by client IP. */
function byIp(event, name, max, windowSeconds, failOpen) {
  return hit(name + ':ip:' + hashIp(clientIp(event)), max, windowSeconds, failOpen);
}

/** Limit by authenticated user id. */
function byUser(userId, name, max, windowSeconds, failOpen) {
  return hit(name + ':user:' + userId, max, windowSeconds, failOpen);
}

/** One shared counter for everybody — a hard ceiling on daily spend. */
function hitGlobal(name, max, windowSeconds) {
  return hit(name + ':global', max, windowSeconds, false);
}

module.exports = { byIp, byUser, hitGlobal, hashIp };
