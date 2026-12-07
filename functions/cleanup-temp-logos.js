// Netlify Scheduled Function (NOT a background function — this one runs
// on its own cron, no HTTP call needed). Runs hourly and purges preview
// jobs nobody ever paid to unlock: deletes the private raw file and the
// logo_jobs row once they are a few hours old. The schedule is declared
// below with schedule(), and old rate-limit rows are purged too.
const { schedule } = require('@netlify/functions');
const { getAdmin } = require('./_lib/supabase');

const handler = async function () {
  const supabase = getAdmin();
  const cutoff = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(); // 6h

  const { data: stale } = await supabase
    .from('logo_jobs')
    .select('id')
    .is('consumed_at', null)
    .lt('created_at', cutoff);

  if (stale && stale.length) {
    const paths = stale.map(function (j) { return j.id + '.png'; });
    await supabase.storage.from('logos-temp').remove(paths);
    await supabase.from('logo_jobs').delete().in('id', stale.map(function (j) { return j.id; }));
    console.log('cleanup-temp-logos: purged ' + stale.length + ' stale preview job(s)');
  }

  // Old rate-limit windows are useless after a day.
  await supabase.rpc('purge_rate_limits');

  return { statusCode: 200, body: 'ok' };
};

exports.handler = schedule('0 * * * *', handler);
