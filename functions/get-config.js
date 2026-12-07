// GET /api/get-config — public, non-secret configuration for the browser.
//
// The Supabase ANON key is designed to be public (it only grants what the
// Row Level Security policies allow). The SERVICE key never leaves the
// functions. Prices are sent for DISPLAY only — the server recomputes them.
const { withHandler, json } = require('./_lib/http');
const P = require('./_lib/pricing');
const { logoEnabled } = require('./_lib/features');

exports.handler = withHandler(['GET'], async (event) => {
  return json(event, 200, {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    pricePerToken: P.PRICE_PER_TOKEN,
    minRechargeUsd: P.MIN_RECHARGE_USD,
    maxRechargeUsd: P.MAX_RECHARGE_USD,
    suggestedAmountsUsd: P.SUGGESTED_AMOUNTS_USD,
    unlockPriceUsd: P.UNLOCK_PRICE_USD,
    unlockCostTokens: P.UNLOCK_COST_TOKENS,
    logoEnabled: logoEnabled(),
  }, { 'Cache-Control': 'public, max-age=300' });
});
