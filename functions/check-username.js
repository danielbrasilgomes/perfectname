// POST /api/check-username  { username }
// Checks GitHub (public API); other platforms can't be checked reliably
// without auth, so the browser just shows profile links for them.
const { withHandler, json, parseJsonBody, HttpError } = require('./_lib/http');
const rateLimit = require('./_lib/rateLimit');

exports.handler = withHandler(['POST'], async (event) => {
  const { username } = parseJsonBody(event, 1024);
  const clean = String(username || '').replace(/^@/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 39);
  if (!clean) throw new HttpError(400, 'Username required.');
  await rateLimit.byIp(event, 'username', 30, 600, true);

  const results = {};
  try {
    const ghRes = await fetch('https://api.github.com/users/' + encodeURIComponent(clean), {
      headers: { 'User-Agent': 'PerfectName-Checker' },
      signal: AbortSignal.timeout(5000),
    });
    results.github = { available: ghRes.status === 404, checked: ghRes.status === 404 || ghRes.status === 200 };
  } catch (e) {
    results.github = { available: null, checked: false };
  }
  ['instagram', 'tiktok', 'twitter', 'youtube'].forEach((p) => { results[p] = { available: null, checked: false, linkOnly: true }; });

  return json(event, 200, { username: clean, results });
});
