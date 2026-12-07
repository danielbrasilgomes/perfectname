// Identifies the caller from the Supabase access token sent in the
// `Authorization: Bearer <token>` header. The user id only comes from a
// token that Supabase itself has verified, never from the request body.
const { getAdmin } = require('./supabase');
const { HttpError, header } = require('./http');

async function requireUser(event) {
  const auth = header(event, 'authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  if (!match) throw new HttpError(401, 'Please sign in to continue.');

  const { data, error } = await getAdmin().auth.getUser(match[1]);
  if (error || !data || !data.user) throw new HttpError(401, 'Your session expired. Please sign in again.');
  return data.user;
}

module.exports = { requireUser };
