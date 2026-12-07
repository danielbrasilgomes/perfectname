// POST /api/create-checkout   (requires login)
//   { amountUsd, jobId? }                → "pay what you want" token recharge
//   { plan, permanentStorage }           → legacy fixed plans (/pricing page)
//
// The token amount is always computed HERE from the trusted rate in
// _lib/pricing.js. The user id comes from the verified Supabase token, and
// the redirect URLs are built on the server (no open redirect via a
// client-supplied returnUrl).
const { withHandler, json, parseJsonBody, HttpError } = require('./_lib/http');
const { requireUser } = require('./_lib/auth');
const rateLimit = require('./_lib/rateLimit');
const { PRICE_PER_TOKEN, MIN_RECHARGE_USD, MAX_RECHARGE_USD, LEGACY_PLANS } = require('./_lib/pricing');
const { requireLogoEnabled } = require('./_lib/features');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function siteUrl() {
  return (process.env.URL || 'https://perfectname.net').replace(/\/$/, '');
}

exports.handler = withHandler(['POST'], async (event) => {
  requireLogoEnabled();
  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
  if (!STRIPE_SECRET_KEY) {
    console.error('create-checkout: STRIPE_SECRET_KEY is not set');
    throw new HttpError(500, 'Checkout is not available right now.');
  }

  const user = await requireUser(event);
  const body = parseJsonBody(event, 2 * 1024);
  await rateLimit.byUser(user.id, 'checkout', 10, 600);

  const base = siteUrl();
  let unitAmountCents, productName, metadata, successUrl, cancelUrl;

  if (body.amountUsd != null) {
    const amount = Math.round(Number(body.amountUsd) * 100) / 100;
    if (!Number.isFinite(amount) || amount < MIN_RECHARGE_USD || amount > MAX_RECHARGE_USD) {
      throw new HttpError(400, 'Amount must be between $' + MIN_RECHARGE_USD + ' and $' + MAX_RECHARGE_USD + '.');
    }
    const tokens = Math.floor(amount / PRICE_PER_TOKEN);
    if (tokens < 1) throw new HttpError(400, 'That amount is too small for even 1 token.');
    unitAmountCents = Math.round(amount * 100);
    productName = 'PerfectName — ' + tokens + ' Tokens';
    metadata = { 'metadata[tokens]': String(tokens) };
    const jobId = typeof body.jobId === 'string' && UUID.test(body.jobId) ? body.jobId : null;
    successUrl = jobId ? base + '/?resume=unlock&job=' + jobId : base + '/?payment=success';
    cancelUrl = base + '/';
  } else {
    const selected = LEGACY_PLANS[body.plan];
    if (!selected) throw new HttpError(400, 'Invalid plan.');
    const permanentStorage = body.permanentStorage === true;
    unitAmountCents = permanentStorage ? selected.amountWithStorage : selected.amount;
    productName = selected.name;
    metadata = {
      'metadata[plan]': body.plan,
      'metadata[tokens]': String(selected.tokens),
      'metadata[permanent_storage]': permanentStorage ? 'true' : 'false',
    };
    successUrl = base + '/dashboard?payment=success';
    cancelUrl = base + '/pricing';
  }

  const params = Object.assign({
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][product_data][name]': productName,
    'line_items[0][price_data][unit_amount]': String(unitAmountCents),
    'line_items[0][quantity]': '1',
    mode: 'payment',
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: user.id,
    'metadata[user_id]': user.id,
    allow_promotion_codes: 'true',
    billing_address_collection: 'auto',
  }, metadata);
  if (user.email) params.customer_email = user.email;

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const session = await stripeRes.json();
  if (!stripeRes.ok) {
    // Detail stays in the log (wrong key, test/live mismatch, bad param…).
    console.error('create-checkout: Stripe rejected the session:', session && session.error && session.error.message);
    throw new HttpError(502, 'Checkout error. Please try again.');
  }
  return json(event, 200, { url: session.url });
});
