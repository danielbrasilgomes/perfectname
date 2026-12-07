-- ============================================================================
-- PerfectName — schema + security hardening
--
-- Safe to run more than once (idempotent). Run it in the Supabase SQL editor
-- or with `supabase db push`. Read docs/SEGURANCA.md first.
--
-- What it does:
--   1. Makes sure every table/column the app uses exists.
--   2. Enables Row Level Security on every table and REPLACES all existing
--      policies with strict ones: a signed-in user can READ only their own
--      rows; balances, jobs, logos and payments can only be WRITTEN by the
--      server (service role) through the functions below.
--   3. Moves money/quota rules into Postgres functions that run in a single
--      transaction with row locks (no race conditions, no double spend).
--   4. Adds rate limiting and Stripe idempotency tables.
-- ============================================================================

-- ─── 1. Tables ──────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  tokens_balance integer not null default 0,
  tokens_total_purchased integer not null default 0,
  logo_free_generations_used integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists tokens_balance integer not null default 0;
alter table public.profiles add column if not exists tokens_total_purchased integer not null default 0;
alter table public.profiles add column if not exists logo_free_generations_used integer not null default 0;
do $$ begin
  alter table public.profiles add constraint profiles_tokens_non_negative check (tokens_balance >= 0);
exception when duplicate_object then null; end $$;

create table if not exists public.logo_jobs (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending',
  prompt text not null,
  industry text, style text, tone text, slogan text,
  preview_base64 text,
  error text,
  charged_with text,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.logo_jobs add column if not exists charged_with text;
alter table public.logo_jobs add column if not exists consumed_at timestamptz;
alter table public.logo_jobs add column if not exists error text;
alter table public.logo_jobs add column if not exists preview_base64 text;
alter table public.logo_jobs add column if not exists updated_at timestamptz not null default now();
alter table public.logo_jobs add column if not exists tone text;
alter table public.logo_jobs add column if not exists slogan text;
create index if not exists logo_jobs_user_idx on public.logo_jobs (user_id, created_at desc);

create table if not exists public.logos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  prompt text, sector text, style text, format text,
  variants integer default 1,
  image_urls text[] not null default '{}',
  status text not null default 'preview',
  permanent_storage boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tool text not null,
  title text,
  messages jsonb not null default '[]',
  meta jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.conversations add column if not exists meta jsonb;
alter table public.conversations add column if not exists updated_at timestamptz not null default now();
create index if not exists conversations_user_idx on public.conversations (user_id, updated_at desc);

alter table public.logos add column if not exists permanent_storage boolean not null default false;
alter table public.logos add column if not exists expires_at timestamptz;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text,
  tokens_added integer not null,
  amount_usd numeric(10, 2),
  permanent_storage boolean not null default false,
  payment_id text,
  created_at timestamptz not null default now()
);

-- Every Stripe event / checkout session processed, so retries never credit twice.
create table if not exists public.stripe_events (
  event_id text primary key,
  session_id text not null unique,
  created_at timestamptz not null default now()
);

-- Fixed-window counters used by functions/_lib/rateLimit.js.
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);

-- ─── 2. Row Level Security ──────────────────────────────────────────────────

alter table public.profiles      enable row level security;
alter table public.logo_jobs     enable row level security;
alter table public.logos         enable row level security;
alter table public.conversations enable row level security;
alter table public.transactions  enable row level security;
alter table public.stripe_events enable row level security;
alter table public.rate_limits   enable row level security;

-- Drop every existing policy on these tables, then recreate only the ones
-- below. Browsers can read their own rows; all writes go through functions.
do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','logo_jobs','logos','conversations','transactions','stripe_events','rate_limits')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Read-only access to your own rows.
create policy profiles_select_own     on public.profiles     for select to authenticated using (id = auth.uid());
create policy logo_jobs_select_own    on public.logo_jobs    for select to authenticated using (user_id = auth.uid());
create policy logos_select_own        on public.logos        for select to authenticated using (user_id = auth.uid());
create policy transactions_select_own on public.transactions for select to authenticated using (user_id = auth.uid());

-- Conversations are the only thing the browser writes, and only its own.
create policy conversations_select_own on public.conversations for select to authenticated using (user_id = auth.uid());
create policy conversations_insert_own on public.conversations for insert to authenticated with check (user_id = auth.uid());
create policy conversations_update_own on public.conversations for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy conversations_delete_own on public.conversations for delete to authenticated using (user_id = auth.uid());

-- stripe_events and rate_limits: no policy at all = no access for anon/authenticated.

-- Belt and braces: even if a permissive policy is added by mistake later,
-- these grants stop the browser from writing balances, jobs or payments.
revoke insert, update, delete on public.profiles, public.logo_jobs, public.logos, public.transactions from anon, authenticated;
revoke all on public.stripe_events, public.rate_limits from anon, authenticated;
revoke all on public.profiles, public.logo_jobs, public.logos, public.conversations, public.transactions from anon;

-- ─── 3. Profile on sign-up ──────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── 4. Business rules (server-only functions) ──────────────────────────────

-- Rate limit: returns true if the call is allowed, false if over the limit.
create or replace function public.rate_limit_hit(p_key text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as rl (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = rl.hits + 1
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

create or replace function public.purge_rate_limits()
returns void language sql security definer set search_path = public as $$
  delete from public.rate_limits where window_start < now() - interval '2 days';
$$;

-- Spends one logo attempt (free allowance first, then 1 token) AND creates
-- the job, in one transaction. The profile row is locked, so parallel
-- requests can't both use the last free slot or the last token.
create or replace function public.spend_logo_attempt(
  p_user_id uuid, p_job_id uuid, p_prompt text,
  p_industry text, p_style text, p_tone text, p_slogan text,
  p_free_limit integer
)
returns table (ok boolean, free boolean, free_remaining integer, tokens_remaining integer)
language plpgsql security definer set search_path = public as $$
declare
  v_profile public.profiles%rowtype;
  v_charged text;
begin
  insert into public.profiles (id) values (p_user_id) on conflict (id) do nothing;
  select * into v_profile from public.profiles where id = p_user_id for update;

  if v_profile.logo_free_generations_used < p_free_limit then
    update public.profiles set logo_free_generations_used = logo_free_generations_used + 1
      where id = p_user_id returning * into v_profile;
    v_charged := 'free';
  elsif v_profile.tokens_balance >= 1 then
    update public.profiles set tokens_balance = tokens_balance - 1
      where id = p_user_id returning * into v_profile;
    v_charged := 'token';
  else
    return query select false, false, 0, v_profile.tokens_balance;
    return;
  end if;

  insert into public.logo_jobs (id, user_id, status, prompt, industry, style, tone, slogan, charged_with)
  values (p_job_id, p_user_id, 'pending', p_prompt, p_industry, p_style, p_tone, p_slogan, v_charged);

  return query select true, v_charged = 'free',
    greatest(0, p_free_limit - v_profile.logo_free_generations_used), v_profile.tokens_balance;
end $$;

-- Marks a job as failed and gives the attempt back — only once per job.
create or replace function public.fail_logo_job_and_refund(p_job_id uuid, p_error text)
returns void language plpgsql security definer set search_path = public as $$
declare v_job public.logo_jobs%rowtype;
begin
  update public.logo_jobs set status = 'error', error = p_error, updated_at = now()
    where id = p_job_id and status in ('pending', 'processing')
    returning * into v_job;
  if not found then return; end if;

  if v_job.charged_with = 'free' then
    update public.profiles set logo_free_generations_used = greatest(0, logo_free_generations_used - 1) where id = v_job.user_id;
  elsif v_job.charged_with = 'token' then
    update public.profiles set tokens_balance = tokens_balance + 1 where id = v_job.user_id;
  end if;
end $$;

-- Charges the unlock price and marks the job as consumed, atomically.
create or replace function public.unlock_logo_spend(p_user_id uuid, p_job_id uuid, p_cost integer)
returns table (status text, tokens_balance integer, prompt text, industry text, style text)
language plpgsql security definer set search_path = public as $$
declare
  v_job public.logo_jobs%rowtype;
  v_balance integer;
begin
  select * into v_job from public.logo_jobs j where j.id = p_job_id and j.user_id = p_user_id for update;
  if not found then return query select 'not_found'::text, 0, null::text, null::text, null::text; return; end if;
  if v_job.status <> 'done' then return query select 'not_ready'::text, 0, null::text, null::text, null::text; return; end if;
  if v_job.consumed_at is not null then return query select 'already_unlocked'::text, 0, null::text, null::text, null::text; return; end if;

  select p.tokens_balance into v_balance from public.profiles p where p.id = p_user_id for update;
  if coalesce(v_balance, 0) < p_cost then
    return query select 'no_tokens'::text, coalesce(v_balance, 0), null::text, null::text, null::text; return;
  end if;

  update public.profiles p set tokens_balance = p.tokens_balance - p_cost where p.id = p_user_id returning p.tokens_balance into v_balance;
  update public.logo_jobs j set consumed_at = now(), updated_at = now() where j.id = p_job_id;
  return query select 'ok'::text, v_balance, v_job.prompt, v_job.industry, v_job.style;
end $$;

-- Undo of unlock_logo_spend when the file copy fails — only once.
create or replace function public.unlock_logo_refund(p_user_id uuid, p_job_id uuid, p_cost integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.logo_jobs set consumed_at = null, updated_at = now()
    where id = p_job_id and user_id = p_user_id and consumed_at is not null;
  if found then
    update public.profiles set tokens_balance = tokens_balance + p_cost where id = p_user_id;
  end if;
end $$;

-- Credits a paid Stripe checkout exactly once (by event id AND session id).
create or replace function public.credit_tokens_from_stripe(
  p_event_id text, p_session_id text, p_user_id uuid, p_tokens integer,
  p_amount_usd numeric, p_plan text, p_permanent_storage boolean
)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.stripe_events (event_id, session_id) values (p_event_id, p_session_id)
  on conflict do nothing;
  if not found then return false; end if; -- already processed

  insert into public.profiles (id) values (p_user_id) on conflict (id) do nothing;
  update public.profiles
    set tokens_balance = tokens_balance + p_tokens,
        tokens_total_purchased = tokens_total_purchased + p_tokens
    where id = p_user_id;

  if p_permanent_storage then
    update public.logos set permanent_storage = true, expires_at = null
      where user_id = p_user_id and status = 'preview';
  end if;

  insert into public.transactions (user_id, plan, tokens_added, amount_usd, permanent_storage, payment_id)
  values (p_user_id, p_plan, p_tokens, p_amount_usd, p_permanent_storage, p_session_id);
  return true;
end $$;

-- Only the server (service role) may call these.
do $$
declare f text;
begin
  foreach f in array array[
    'rate_limit_hit(text, integer, integer)',
    'purge_rate_limits()',
    'spend_logo_attempt(uuid, uuid, text, text, text, text, text, integer)',
    'fail_logo_job_and_refund(uuid, text)',
    'unlock_logo_spend(uuid, uuid, integer)',
    'unlock_logo_refund(uuid, uuid, integer)',
    'credit_tokens_from_stripe(text, text, uuid, integer, numeric, text, boolean)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ─── 5. Storage buckets ─────────────────────────────────────────────────────
-- logos-temp: PRIVATE (clean, unwatermarked files before payment).
-- logos:      public read (files the user already paid for).
insert into storage.buckets (id, name, public) values ('logos-temp', 'logos-temp', false)
  on conflict (id) do update set public = false;
insert into storage.buckets (id, name, public) values ('logos', 'logos', true)
  on conflict (id) do nothing;
-- No storage.objects policies are created for anon/authenticated: uploads
-- and downloads happen only through the functions with the service role.
