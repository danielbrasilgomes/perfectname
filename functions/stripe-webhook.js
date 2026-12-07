// POST /api/stripe-webhook   (called by Stripe only)
//
//   1. the Stripe-Signature header is verified against STRIPE_WEBHOOK_SECRET
//      (no secret configured = every call rejected);
//   2. only paid sessions are credited;
//   3. crediting is idempotent — credit_tokens_from_stripe() records the
//      event id and the session id, so Stripe retries never credit twice.
const { getAdmin } = require('./_lib/supabase');
const { rawBody, header } = require('./_lib/http');
const { verifyStripeSignature } = require('./_lib/stripeSignature');
const { LEGACY_PLANS } = require('./_lib/pricing');

const reply = (status, body) => ({ statusCode: status, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const body = rawBody(event);
  if (!secret || !verifyStripeSignature(body, header(event, 'stripe-signature'), secret)) {
    console.warn('stripe-webhook: invalid or missing signature');
    return reply(400, { error: 'Invalid signature' });
  }

  let payload;
  try { payload = JSON.parse(body); } catch (e) { return reply(400, { error: 'Invalid payload' }); }

  if (payload.type !== 'checkout.session.completed') return reply(200, { received: true, ignored: payload.type });

  const session = payload.data && payload.data.object;
  if (!session || session.payment_status !== 'paid') return reply(200, { received: true, ignored: 'not paid' });

  const md = session.metadata || {};
  const userId = md.user_id || session.client_reference_id;
  const plan = md.plan || null;
  // metadata.tokens was computed server-side by create-checkout.js and is
  // signed by Stripe; the plan table is the fallback for old sessions.
  const tokens = parseInt(md.tokens, 10) || (LEGACY_PLANS[plan] && LEGACY_PLANS[plan].tokens) || 0;
  if (!userId || tokens < 1) {
    console.error('stripe-webhook: session ' + session.id + ' has no user_id/tokens metadata');
    return reply(200, { received: true, ignored: 'missing metadata' });
  }

  const { error } = await getAdmin().rpc('credit_tokens_from_stripe', {
    p_event_id: payload.id,
    p_session_id: session.id,
    p_user_id: userId,
    p_tokens: tokens,
    p_amount_usd: typeof session.amount_total === 'number' ? session.amount_total / 100 : 0,
    p_plan: plan || 'recharge',
    p_permanent_storage: md.permanent_storage === 'true',
  });
  if (error) {
    // 500 makes Stripe retry later; idempotency makes the retry safe.
    console.error('stripe-webhook: crediting failed:', error.message);
    return reply(500, { error: 'Temporary failure' });
  }
  return reply(200, { received: true });
};
