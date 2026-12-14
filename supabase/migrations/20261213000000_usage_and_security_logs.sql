-- ============================================================================
-- Usage and security logs.
--
--   stats_hourly     counters per hour (visits per page, country, language,
--                    services used, API answers, redirects). No personal data.
--   security_events  suspicious requests (404, 403, 429, probes such as
--                    /wp-admin or /.env, honeypot hits), with the IP hashed.
--                    Capped per IP and kept 30 days.
--
-- Written only by the server (service_role). Read only by the logs_reader
-- role, used by the dashboard on the owner's computer. Safe to run twice.
-- ============================================================================

create table if not exists public.stats_hourly (
  hour timestamptz not null,
  kind text not null,
  key text not null,
  hits integer not null default 0,
  primary key (hour, kind, key)
);

create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  ip_hash text not null,
  kind text not null,
  status integer,
  method text,
  path text,
  user_agent text,
  country text
);
create index if not exists security_events_at_idx on public.security_events (at);
create index if not exists security_events_ip_idx on public.security_events (ip_hash, at);

alter table public.stats_hourly enable row level security;
alter table public.security_events enable row level security;
revoke all on public.stats_hourly, public.security_events from anon, authenticated;

-- ─── Writers (server only) ─────────────────────────────────────────────────

-- Adds one hit to each { kind, key } in the list (max 20 per call).
create or replace function public.log_counts(p_items jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.stats_hourly as s (hour, kind, key, hits)
  select date_trunc('hour', now()), k, v, count(*)::int
  from (
    select left(coalesce(x->>'kind', ''), 40) as k, left(coalesce(x->>'key', ''), 160) as v
    from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end)
      with ordinality as t(x, n)
    where n <= 20 and coalesce(x->>'kind', '') <> ''
  ) items
  group by k, v
  on conflict (hour, kind, key) do update set hits = s.hits + excluded.hits;
$$;

-- Records a suspicious request. Always counted; stored in detail only while
-- that IP stays under 30 events per hour and the whole site under 3000, so a
-- flood cannot fill the database.
create or replace function public.log_security(
  p_ip_hash text, p_kind text, p_status integer, p_method text, p_path text, p_user_agent text, p_country text
) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.log_counts(jsonb_build_array(jsonb_build_object('kind', 'security', 'key', p_kind)));
  if (select count(*) from public.security_events where ip_hash = p_ip_hash and at > now() - interval '1 hour') >= 30
     or (select count(*) from public.security_events where at > now() - interval '1 hour') >= 3000 then
    perform public.log_counts(jsonb_build_array(jsonb_build_object('kind', 'security-capped', 'key', p_kind)));
    return;
  end if;
  insert into public.security_events (ip_hash, kind, status, method, path, user_agent, country)
  values (left(coalesce(p_ip_hash, ''), 64), left(coalesce(p_kind, ''), 40), p_status, left(p_method, 10),
          left(p_path, 200), left(p_user_agent, 200), left(p_country, 8));
end $$;

create or replace function public.purge_logs()
returns void language sql security definer set search_path = public as $$
  delete from public.security_events where at < now() - interval '30 days';
  delete from public.stats_hourly where hour < now() - interval '400 days';
$$;

-- ─── Reader (the owner's dashboard) ───────────────────────────────────────

-- Sign-ups per day: counts only, never who.
create or replace function public.signups_per_day(p_days integer default 30)
returns table (day date, signups bigint) language sql stable security definer set search_path = public as $$
  select (created_at at time zone 'UTC')::date as day, count(*)
  from public.profiles
  where created_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC')
                      - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 400) - 1)
  group by 1 order by 1;
$$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'logs_reader') then
    create role logs_reader nologin;
  end if;
end $$;
-- A slow or runaway query from the dashboard cannot load the database.
alter role logs_reader set statement_timeout = '15s';
alter role logs_reader set default_transaction_read_only = on;
alter role logs_reader connection limit 3;
grant usage on schema public to logs_reader;
grant select on public.stats_hourly, public.security_events to logs_reader;
drop policy if exists logs_reader_select on public.stats_hourly;
create policy logs_reader_select on public.stats_hourly for select to logs_reader using (true);
drop policy if exists logs_reader_select on public.security_events;
create policy logs_reader_select on public.security_events for select to logs_reader using (true);

do $$
declare f text;
begin
  foreach f in array array['log_counts(jsonb)', 'log_security(text, text, integer, text, text, text, text)', 'purge_logs()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated, logs_reader', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
  execute 'revoke all on function public.signups_per_day(integer) from public, anon, authenticated';
  execute 'grant execute on function public.signups_per_day(integer) to service_role, logs_reader';
end $$;
