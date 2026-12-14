// Netlify Scheduled Function: runs every hour on its own cron (no HTTP call
// needed). Purges rate-limit windows that are no longer useful and log rows
// past their retention (security detail 30 days, counters 400 days).
const { schedule } = require('@netlify/functions');
const { getAdmin } = require('./_lib/supabase');

const handler = async function () {
  await getAdmin().rpc('purge_rate_limits');
  await getAdmin().rpc('purge_logs');
  return { statusCode: 200, body: 'ok' };
};

exports.handler = schedule('0 * * * *', handler);
