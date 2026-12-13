// Netlify Scheduled Function: runs every hour on its own cron (no HTTP call
// needed) and purges rate-limit windows that are no longer useful.
const { schedule } = require('@netlify/functions');
const { getAdmin } = require('./_lib/supabase');

const handler = async function () {
  await getAdmin().rpc('purge_rate_limits');
  return { statusCode: 200, body: 'ok' };
};

exports.handler = schedule('0 * * * *', handler);
