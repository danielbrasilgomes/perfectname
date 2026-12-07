// POST /api/unlock-logo  { jobId }   (requires login)
// Promotes a watermarked preview into the real logo: spends
// UNLOCK_COST_TOKENS, copies the clean file from the private "logos-temp"
// bucket to the public "logos" bucket and records it in `logos`.
//
// The token spend + "job not yet unlocked" check happen in ONE Postgres
// transaction (unlock_logo_spend), so two parallel clicks can never unlock
// twice or charge twice. The user id comes from the verified token, never
// from the request body.
const { withHandler, json, parseJsonBody, HttpError } = require('./_lib/http');
const { requireUser } = require('./_lib/auth');
const rateLimit = require('./_lib/rateLimit');
const { getAdmin } = require('./_lib/supabase');
const { UNLOCK_COST_TOKENS } = require('./_lib/pricing');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

exports.handler = withHandler(['POST'], async (event) => {
  const user = await requireUser(event);
  const { jobId } = parseJsonBody(event, 2 * 1024);
  if (typeof jobId !== 'string' || !UUID.test(jobId)) throw new HttpError(400, 'Invalid logo.');
  await rateLimit.byUser(user.id, 'unlock', 20, 600);

  const supabase = getAdmin();
  const { data, error } = await supabase.rpc('unlock_logo_spend', { p_user_id: user.id, p_job_id: jobId, p_cost: UNLOCK_COST_TOKENS });
  if (error) {
    console.error('unlock_logo_spend failed:', error.message);
    throw new HttpError(500, 'Could not unlock this logo. Please try again.');
  }
  const r = Array.isArray(data) ? data[0] : data;
  if (!r || r.status === 'not_found') throw new HttpError(404, 'Logo not found. It may have expired.');
  if (r.status === 'not_ready') throw new HttpError(409, 'Logo is not ready yet.');
  if (r.status === 'already_unlocked') throw new HttpError(409, 'This logo was already secured.');
  if (r.status === 'no_tokens') {
    throw new HttpError(402, 'Not enough tokens.', { code: 'NO_TOKENS', tokensNeeded: UNLOCK_COST_TOKENS, tokensHave: r.tokens_balance });
  }

  // Tokens are spent. If anything below fails, give them back.
  try {
    const { data: fileData, error: dlErr } = await supabase.storage.from('logos-temp').download(jobId + '.png');
    if (dlErr || !fileData) throw new Error('download failed: ' + (dlErr && dlErr.message));
    const buffer = Buffer.from(await fileData.arrayBuffer());

    const finalPath = user.id + '/' + jobId + '.png';
    const up = await supabase.storage.from('logos').upload(finalPath, buffer, { contentType: 'image/png', upsert: true });
    if (up.error) throw new Error('upload failed: ' + up.error.message);
    const { data: pub } = supabase.storage.from('logos').getPublicUrl(finalPath);

    const expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const ins = await supabase.from('logos').insert({
      user_id: user.id, prompt: r.prompt, sector: r.industry, style: r.style, format: 'square',
      variants: 1, image_urls: [pub.publicUrl], status: 'preview', permanent_storage: false,
      expires_at: expiresAt.toISOString(),
    });
    if (ins.error) throw new Error('insert failed: ' + ins.error.message);

    await supabase.storage.from('logos-temp').remove([jobId + '.png']);
    return json(event, 200, { success: true, url: pub.publicUrl, tokensRemaining: r.tokens_balance });
  } catch (err) {
    console.error('unlock-logo fulfilment failed, refunding:', err.message);
    await supabase.rpc('unlock_logo_refund', { p_user_id: user.id, p_job_id: jobId, p_cost: UNLOCK_COST_TOKENS });
    throw new HttpError(500, 'Could not retrieve the generated image. Your tokens were not charged.');
  }
});
