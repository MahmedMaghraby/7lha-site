-- ============================================================
-- Referral codes for حلّها: which centre a browser came from.
--
-- Run ONCE in Supabase -> SQL Editor. Safe to run twice.
--
-- What this adds, in plain words:
--   1. attempts gains two columns: referral_code (the code the browser arrived
--      with) and created_at (there was no timestamp before, so nothing could be
--      counted "since" a date).
--   2. referral_codes: the codes we hand out. code + the centre or teacher name.
--   3. attribution_overrides: a record of moving one browser from one code to
--      another. Never an update in place: an override that cannot be audited is
--      worse than no override, because a count silently changes meaning.
--   4. Two views: referral_counts (per code) and referral_unknown (codes used
--      that we never issued — a typo'd code is a fact about a visit).
--
-- What this does NOT do: no accounts, no logins, no payments, no settlement
-- numbers. The count is browsers, not people: two phones are two, and clearing
-- site data makes a third.
-- ============================================================

-- 1. attempts: the code a browser arrived with, and when the answer happened.
alter table public.attempts
  add column if not exists referral_code text,
  add column if not exists created_at   timestamptz not null default now();

create index if not exists attempts_referral_code_idx on public.attempts (lower(referral_code));
create index if not exists attempts_user_key_idx      on public.attempts (user_key);

-- The site writes attempts with the anon key. Column privileges are separate
-- from RLS, so the new column has to be allowed explicitly.
grant insert (question_id, user_key, chosen_choice, is_correct, referral_code) on public.attempts to anon;

-- 2. The codes we hand out.
create table if not exists public.referral_codes (
  code       text primary key,
  label      text not null,          -- the centre or teacher this code belongs to
  contact    text,                   -- phone or anything he uses to reach them
  note       text,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  -- The centre's own page lives at /c/<token>. A code like khaled1626 is short,
  -- human and printed on a poster, so it is a share code, not a secret; the
  -- token is the secret and never appears in a link a student sees. Rotating it
  -- is how a link is revoked.
  token      text unique,
  constraint referral_codes_lower check (code = lower(code))
);

-- 3. Moving a browser. Append-only: the newest row wins, and every row stays.
create table if not exists public.attribution_overrides (
  id         uuid primary key default gen_random_uuid(),
  user_key   text not null,
  code       text not null,          -- the code this browser now belongs to
  moved_from text,                   -- what it was before, as observed at the time
  moved_by   text,                   -- who did it
  note       text,                   -- why
  moved_at   timestamptz not null default now()
);

create index if not exists attribution_overrides_user_idx on public.attribution_overrides (user_key, moved_at desc);

-- 4a. Per code: distinct browsers, answers, first and last seen.
--     The override wins over the code on the attempt row, because a centre's
--     existing students answered before the code existed.
create or replace view public.referral_counts as
with latest_override as (
  select distinct on (user_key) user_key, code
    from public.attribution_overrides
   order by user_key, moved_at desc
),
attributed as (
  select a.user_key,
         a.created_at,
         coalesce(o.code, lower(a.referral_code)) as code
    from public.attempts a
    left join latest_override o on o.user_key = a.user_key
)
select coalesce(c.code, t.code)                as code,
       c.label,
       c.active,
       count(distinct t.user_key)              as browsers,
       count(*)                                as answers,
       min(t.created_at)                       as first_seen,
       max(t.created_at)                       as last_seen,
       (c.code is null)                        as unknown_code
  from attributed t
  left join public.referral_codes c on lower(c.code) = t.code
 where t.code is not null
 group by coalesce(c.code, t.code), c.label, c.active, (c.code is null)
 order by count(distinct t.user_key) desc;

-- 4b. Codes used that we never issued, on their own, so a typo shows up.
create or replace view public.referral_unknown as
select code, count(distinct user_key) as browsers, count(*) as answers,
       min(created_at) as first_seen, max(created_at) as last_seen
  from (
    select coalesce(o.code, lower(a.referral_code)) as code, a.user_key, a.created_at
      from public.attempts a
      left join (
        select distinct on (user_key) user_key, code
          from public.attribution_overrides
         order by user_key, moved_at desc
      ) o on o.user_key = a.user_key
  ) t
 where code is not null
   and code not in (select lower(code) from public.referral_codes)
 group by code
 order by 2 desc;

-- 5. Lock it down. These numbers are his business, not the public's.
revoke all on public.referral_codes        from anon, authenticated;

-- 6. The centre's own numbers, by token and nothing else.
--    Security definer so it can read the views without granting them; it returns
--    exactly one row, for the token it was given, and an empty result for any
--    other. A token is the only thing it accepts, so there is nothing to change
--    in a URL that reaches another centre's numbers.
create or replace function public.centre_stats(p_token text)
returns table (label text, browsers bigint, answers bigint, first_seen timestamptz, last_seen timestamptz)
language sql
security definer
set search_path = public
as $$
  select c.label, r.browsers, r.answers, r.first_seen, r.last_seen
    from public.referral_codes c
    join public.referral_counts r on lower(r.code) = lower(c.code)
   where c.token is not null
     and p_token is not null
     and c.token = p_token
     and c.active
$$;

revoke all on function public.centre_stats(text) from public;
grant execute on function public.centre_stats(text) to anon, authenticated;
revoke all on public.attribution_overrides from anon, authenticated;
revoke all on public.referral_counts       from anon, authenticated;
revoke all on public.referral_unknown      from anon, authenticated;
