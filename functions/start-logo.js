// POST /api/start-logo  { answers }   (requires login)
//
// The only way to start a logo generation. In one server-side flow it:
//   1. identifies the user from the Supabase access token,
//   2. validates the answers and builds the Ideogram prompt,
//   3. spends one attempt atomically in Postgres (free allowance first,
//      then 1 token) and creates the logo_jobs row — see spend_logo_attempt(),
//   4. triggers the background function with an internal secret.
const crypto = require('crypto');
const { withHandler, json, parseJsonBody, HttpError } = require('./_lib/http');
const { requireUser } = require('./_lib/auth');
const { parseOr400 } = require('./_lib/validate');
const rateLimit = require('./_lib/rateLimit');
const { getAdmin } = require('./_lib/supabase');
const { LogoAnswers, buildLogoPrompt } = require('./_lib/logo');
const { LOGO_LIFETIME_FREE_GENERATIONS } = require('./_lib/pricing');
const { requireLogoEnabled } = require('./_lib/features');

exports.handler = withHandler(['POST'], async (event) => {
  requireLogoEnabled();
  const user = await requireUser(event);
  const body = parseJsonBody(event, 8 * 1024);
  const answers = parseOr400(LogoAnswers, body.answers);

  // Even paying users are throttled: protects against scripts and double clicks.
  await rateLimit.byUser(user.id, 'logo', 6, 600);
  await rateLimit.hitGlobal('logo-global-day', Number(process.env.LOGO_GLOBAL_DAILY_CAP || 500), 86400);

  const supabase = getAdmin();
  const jobId = crypto.randomUUID();
  const prompt = buildLogoPrompt(answers);

  const { data, error } = await supabase.rpc('spend_logo_attempt', {
    p_user_id: user.id,
    p_job_id: jobId,
    p_prompt: prompt,
    p_industry: answers.industry || null,
    p_style: answers.style,
    p_tone: answers.tone,
    p_slogan: answers.slogan || null,
    p_free_limit: LOGO_LIFETIME_FREE_GENERATIONS,
  });
  if (error) {
    console.error('spend_logo_attempt failed:', error.message);
    throw new HttpError(500, 'Could not start your logo. Please try again.');
  }
  const result = Array.isArray(data) ? data[0] : data;
  if (!result || !result.ok) {
    throw new HttpError(402, 'You are out of free generations and tokens.', { code: 'NO_TOKENS' });
  }

  // Fire the background job. Netlify answers 202 immediately.
  const base = process.env.URL || 'http://localhost:8888';
  try {
    const res = await fetch(base + '/.netlify/functions/generate-logo-background', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-secret': process.env.INTERNAL_FUNCTION_SECRET || '' },
      body: JSON.stringify({ jobId }),
    });
    if (res.status >= 400) throw new Error('background function returned ' + res.status);
  } catch (err) {
    console.error('could not trigger generate-logo-background:', err.message);
    await supabase.rpc('fail_logo_job_and_refund', { p_job_id: jobId, p_error: 'Could not start generation.' });
    throw new HttpError(503, 'Could not start your logo right now. Your attempt was not charged.');
  }

  return json(event, 200, {
    jobId,
    free: result.free,
    freeRemaining: result.free_remaining,
    tokensRemaining: result.tokens_remaining,
  });
});
