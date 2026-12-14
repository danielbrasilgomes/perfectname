import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
// Runs the real migration on an in-memory Postgres (PGlite) with Supabase-like
// stubs, then checks RLS and the money/quota functions.  npm run test:sql
const migrationsDir = new URL('../../supabase/migrations/', import.meta.url);
const sql = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => fs.readFileSync(new URL(f, migrationsDir), 'utf8')).join('\n');
const db = new PGlite();
const q = async (s, p) => (await db.query(s, p)).rows;
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };

// Supabase-like stubs
await db.exec(`
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean);
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
-- simulate an old, permissive policy that must be removed
create table public.profiles (id uuid primary key references auth.users(id), tokens_balance int default 0, created_at timestamptz default now());
alter table public.profiles enable row level security;
create policy "Users can update own profile" on public.profiles for update using (true);
grant all on public.profiles to anon, authenticated;
`);
await db.exec(sql);
await db.exec(sql); // idempotent
ok(true, 'migration runs twice');

const U = '11111111-1111-1111-1111-111111111111', V = '22222222-2222-2222-2222-222222222222';
await db.exec(`insert into auth.users values ('${U}','a@x'),('${V}','b@x')`);
ok((await q(`select count(*)::int c from public.profiles`))[0].c === 2, 'trigger creates profiles');
ok((await q(`select count(*)::int c from pg_policies where policyname='Users can update own profile'`))[0].c === 0, 'old permissive policy dropped');

// free attempts then tokens
const job = (i) => `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`;
for (let i = 1; i <= 2; i++) {
  const r = (await q(`select * from spend_logo_attempt($1,$2,'p',null,'any','professional',null,2)`, [U, job(i)]))[0];
  ok(r.ok && r.free, 'free attempt ' + i + ' (remaining ' + r.free_remaining + ')');
}
let r = (await q(`select * from spend_logo_attempt($1,$2,'p',null,'any','professional',null,2)`, [U, job(3)]))[0];
ok(!r.ok, 'no free left and no tokens -> refused');
ok((await q(`select count(*)::int c from logo_jobs where id=$1`, [job(3)]))[0].c === 0, 'refused attempt creates no job');

// stripe credit idempotent
await q(`select credit_tokens_from_stripe('evt_1','cs_1',$1,40,20,'recharge',false)`, [U]);
const dup = (await q(`select credit_tokens_from_stripe('evt_1','cs_1',$1,40,20,'recharge',false) r`, [U]))[0].r;
const dup2 = (await q(`select credit_tokens_from_stripe('evt_2','cs_1',$1,40,20,'recharge',false) r`, [U]))[0].r;
ok(!dup && !dup2, 'duplicate event / session not credited');
ok((await q(`select tokens_balance from profiles where id=$1`, [U]))[0].tokens_balance === 40, 'balance 40 after one credit');

r = (await q(`select * from spend_logo_attempt($1,$2,'p',null,'any','professional',null,2)`, [U, job(4)]))[0];
ok(r.ok && !r.free && r.tokens_remaining === 39, 'paid attempt spends 1 token');
await q(`select fail_logo_job_and_refund($1,'x')`, [job(4)]);
await q(`select fail_logo_job_and_refund($1,'x')`, [job(4)]);
ok((await q(`select tokens_balance from profiles where id=$1`, [U]))[0].tokens_balance === 40, 'failed job refunded exactly once');

// unlock
await q(`update logo_jobs set status='done' where id=$1`, [job(1)]);
ok((await q(`select status from unlock_logo_spend($1,$2,30)`, [V, job(1)]))[0].status === 'not_found', 'other user cannot unlock my job');
ok((await q(`select status from unlock_logo_spend($1,$2,30)`, [U, job(2)]))[0].status === 'not_ready', 'pending job cannot be unlocked');
r = (await q(`select * from unlock_logo_spend($1,$2,30)`, [U, job(1)]))[0];
ok(r.status === 'ok' && r.tokens_balance === 10, 'unlock charges 30');
ok((await q(`select status from unlock_logo_spend($1,$2,30)`, [U, job(1)]))[0].status === 'already_unlocked', 'double unlock refused');
await q(`select unlock_logo_refund($1,$2,30)`, [U, job(1)]);
await q(`select unlock_logo_refund($1,$2,30)`, [U, job(1)]);
ok((await q(`select tokens_balance from profiles where id=$1`, [U]))[0].tokens_balance === 40, 'unlock refund exactly once');
ok((await q(`select status from unlock_logo_spend($1,$2,999)`, [U, job(1)]))[0].status === 'no_tokens', 'not enough tokens');

// rate limit
const hits = [];
for (let i = 0; i < 4; i++) hits.push((await q(`select rate_limit_hit('k',3,60) r`))[0].r);
ok(JSON.stringify(hits) === '[true,true,true,false]', 'rate limit blocks the 4th hit');

// RLS as a signed-in browser user
await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${V}',false);`);
const tryq = async (s) => { try { await db.query(s); return 'allowed'; } catch (e) { return 'denied'; } };
ok((await q(`select count(*)::int c from profiles`))[0].c === 1, 'user sees only own profile');
ok((await q(`select count(*)::int c from logo_jobs`))[0].c === 0, "user can't see others' jobs");
ok(await tryq(`update profiles set tokens_balance=99999`) === 'denied', 'user cannot change own balance');
ok(await tryq(`insert into logo_jobs (id,user_id,prompt) values (gen_random_uuid(),'${V}','x')`) === 'denied', 'user cannot insert jobs');
ok(await tryq(`select spend_logo_attempt('${V}',gen_random_uuid(),'p',null,'a','b',null,99)`) === 'denied', 'user cannot call spend function');
ok(await tryq(`select credit_tokens_from_stripe('e','s','${V}',1000,0,'x',false)`) === 'denied', 'user cannot call credit function');
ok(await tryq(`select rate_limit_hit('x',1,1)`) === 'denied', 'user cannot call rate limit function');
ok(await tryq(`insert into conversations (user_id,tool) values ('${V}','business')`) === 'allowed', 'user can save own conversation');
ok(await tryq(`insert into conversations (user_id,tool) values ('${U}','business')`) === 'denied', "user can't write conversation for someone else");
await db.exec(`reset role; set role anon; select set_config('request.jwt.claim.sub','',false);`);
ok(await tryq(`select * from profiles`) === 'denied', 'anonymous cannot read profiles');
await db.exec(`reset role`);
ok((await q(`select public from storage.buckets where id='logos-temp'`))[0].public === false, 'logos-temp bucket is private');

// ── Usage and security logs ──
await q(`select log_counts($1::jsonb)`, [JSON.stringify([{ kind: 'visit', key: '/' }, { kind: 'visit', key: '/' }, { kind: 'country', key: 'BR' }])]);
await q(`select log_counts($1::jsonb)`, [JSON.stringify([{ kind: 'visit', key: '/' }])]);
ok((await q(`select hits from stats_hourly where kind='visit' and key='/'`))[0].hits === 3, 'counters add up in the same hour');
await q(`select log_counts($1::jsonb)`, [JSON.stringify(Array.from({ length: 50 }, () => ({ kind: 'flood', key: 'x' })))]);
ok((await q(`select hits from stats_hourly where kind='flood'`))[0].hits === 20, 'at most 20 counters per call');
for (let i = 0; i < 35; i++) await q(`select log_security('abc','probe',404,'GET','/wp-admin','curl','US')`);
ok((await q(`select count(*)::int c from security_events where ip_hash='abc'`))[0].c === 30, 'detail capped at 30 per IP per hour');
ok((await q(`select hits from stats_hourly where kind='security' and key='probe'`))[0].hits === 35, 'every security event still counted');
ok((await q(`select hits from stats_hourly where kind='security-capped'`))[0].hits === 5, 'capped events counted apart');
await q(`insert into security_events (at, ip_hash, kind) values (now() - interval '31 days', 'old', 'probe')`);
await q(`select purge_logs()`);
ok((await q(`select count(*)::int c from security_events where ip_hash='old'`))[0].c === 0, 'security detail older than 30 days purged');

await db.exec(`set role anon`);
ok(await tryq(`select * from stats_hourly`) === 'denied', 'anonymous cannot read counters');
ok(await tryq(`select log_counts('[]'::jsonb)`) === 'denied', 'anonymous cannot write counters');
await db.exec(`reset role; set role authenticated`);
ok(await tryq(`select * from security_events`) === 'denied', 'signed-in users cannot read security events');
ok(await tryq(`select log_security('a','b',1,'c','d','e','f')`) === 'denied', 'signed-in users cannot write security events');
await db.exec(`reset role; set role logs_reader`);
ok((await q(`select count(*)::int c from security_events`))[0].c === 30, 'reader sees security events');
ok((await q(`select count(*)::int c from signups_per_day(30)`))[0].c >= 1, 'reader sees sign-up counts');
ok(await tryq(`select * from profiles`) === 'denied', 'reader cannot read profiles (emails)');
ok(await tryq(`delete from security_events`) === 'denied', 'reader cannot delete');
ok(await tryq(`select log_counts('[]'::jsonb)`) === 'denied', 'reader cannot write');
await db.exec(`reset role`);
