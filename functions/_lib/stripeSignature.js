// Verifies the `Stripe-Signature` header exactly as Stripe documents it:
// HMAC-SHA256 of "<timestamp>.<raw body>" with the endpoint's signing
// secret (whsec_...), compared in constant time, with a 5-minute tolerance
// against replays. No SDK needed.
const crypto = require('crypto');

function verifyStripeSignature(rawBody, sigHeader, secret, toleranceSeconds, nowSeconds) {
  if (!rawBody || !sigHeader || !secret) return false;
  const parts = String(sigHeader).split(',').map((p) => p.trim().split('='));
  const t = (parts.find((p) => p[0] === 't') || [])[1];
  const signatures = parts.filter((p) => p[0] === 'v1').map((p) => p[1]);
  if (!t || !signatures.length) return false;

  const now = nowSeconds != null ? nowSeconds : Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(t)) > (toleranceSeconds || 300)) return false;

  const expected = crypto.createHmac('sha256', secret).update(t + '.' + rawBody, 'utf8').digest('hex');
  const exp = Buffer.from(expected, 'hex');
  return signatures.some((s) => {
    const got = Buffer.from(String(s), 'hex');
    return got.length === exp.length && crypto.timingSafeEqual(got, exp);
  });
}

module.exports = { verifyStripeSignature };
