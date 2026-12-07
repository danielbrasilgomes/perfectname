// Single source of truth for prices and limits. Everything that decides
// money or quotas reads from here — never from the browser.
//
// get-config.js sends the DISPLAY values to the browser (so the "≈ N
// tokens" preview matches), but create-checkout.js, start-logo.js and
// unlock-logo.js recompute everything server-side.

// "Pay what you want" token recharge: the client picks a dollar amount and
// the server works out the token count.
const PRICE_PER_TOKEN = 0.50; // USD per token — $5 → 10 tokens.

// Removing the watermark from a chosen logo costs $15 worth of tokens.
const UNLOCK_PRICE_USD = 15;

// Free logo generations per ACCOUNT (lifetime, not per conversation). The
// counter lives in profiles.logo_free_generations_used and is spent
// atomically by the spend_logo_attempt() SQL function.
const LOGO_LIFETIME_FREE_GENERATIONS = 9;

// Legacy fixed plans still sold on /pricing.
const LEGACY_PLANS = {
  starter:    { amount: 1290, amountWithStorage: 1590, tokens: 10, name: 'PerfectName Starter — 10 Tokens' },
  creator:    { amount: 2490, amountWithStorage: 2790, tokens: 35, name: 'PerfectName Creator — 35 Tokens' },
  enterprise: { amount: 4990, amountWithStorage: 5290, tokens: 80, name: 'PerfectName Enterprise — 80 Tokens' },
};

module.exports = {
  PRICE_PER_TOKEN,
  UNLOCK_PRICE_USD,
  // Rounds UP so the client always pays at least $15 worth.
  UNLOCK_COST_TOKENS: Math.ceil(UNLOCK_PRICE_USD / PRICE_PER_TOKEN),
  MIN_RECHARGE_USD: 5,
  MAX_RECHARGE_USD: 300,
  SUGGESTED_AMOUNTS_USD: [5, 10, 20],
  LOGO_LIFETIME_FREE_GENERATIONS,
  LEGACY_PLANS,
};
