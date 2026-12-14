// Everything the report and the dashboard show, from the log tables only.
// `query(sql, params)` must return the rows; it runs as the read-only
// logs_reader role, so these queries cannot change anything.

// "N days" = today plus the N-1 days before it, in whole UTC days.
const START = "(date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') - make_interval(days => $1::int - 1)";
const SINCE = 'hour >= ' + START;
const SINCE_AT = 'at >= ' + START;

export async function collect(query, days = 7) {
  const d = Math.min(Math.max(Number(days) || 7, 1), 400);
  const top = (kind, limit = 15) => query(
    `select key, sum(hits)::int as hits from stats_hourly where kind = $2 and ${SINCE} group by key order by hits desc, key limit ${limit}`,
    [d, kind]);
  const total = async (kind) => (await query(
    `select coalesce(sum(hits), 0)::int as hits from stats_hourly where kind = $2 and ${SINCE}`, [d, kind]))[0].hits;

  const [visits, botVisits, securityTotal, securityCapped] = await Promise.all(
    ['visit', 'visit-bot', 'security', 'security-capped'].map(total));
  const services = await top('service', 30);

  const visitsByDay = await query(
    `select to_char((hour at time zone 'UTC')::date, 'YYYY-MM-DD') as day,
            coalesce(sum(hits) filter (where kind = 'visit'), 0)::int as visits,
            coalesce(sum(hits) filter (where kind = 'visit-bot'), 0)::int as bots,
            coalesce(sum(hits) filter (where kind = 'security'), 0)::int as security
       from stats_hourly where kind in ('visit', 'visit-bot', 'security') and ${SINCE}
      group by 1 order by 1`, [d]);

  const topIps = await query(
    `select ip_hash, count(*)::int as events,
            string_agg(distinct kind, ', ') as kinds,
            (array_agg(distinct path))[1:4] as paths,
            max(country) as country,
            to_char(max(at) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as last_seen
       from security_events where ${SINCE_AT}
      group by ip_hash order by events desc limit 15`, [d]);
  const topPaths = await query(
    `select path, kind, count(*)::int as events
       from security_events where ${SINCE_AT}
      group by path, kind order by events desc limit 20`, [d]);
  const signups = await query(
    `select to_char(day, 'YYYY-MM-DD') as day, signups::int as signups from signups_per_day($1::int)`, [d]);

  return {
    days: d,
    generatedAt: new Date().toISOString(),
    totals: {
      visits, botVisits,
      servicesUsed: services.reduce((s, r) => s + r.hits, 0),
      signups: signups.reduce((s, r) => s + r.signups, 0),
      security: securityTotal, securityCapped,
    },
    visitsByDay,
    pages: await top('visit'),
    countries: await top('country'),
    langs: await top('lang'),
    devices: await top('device'),
    services,
    serviceLangs: await top('service-lang'),
    api: await top('api', 30),
    redirects: await top('redirect'),
    securityByKind: await top('security'),
    topIps,
    topPaths,
    signups,
  };
}
