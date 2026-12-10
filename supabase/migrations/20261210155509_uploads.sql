-- Migration 2: uploaded matches and their big result files.
--
-- Builds on migration 1 (clubs and coaches). From Nova's agreed design
-- (database_pdf/Database.pdf decisions 28-38, website_pdf/Website.pdf decisions 38-46):
--   customer_clubs.plan_started_on  the club's payment day; the monthly count restarts on it
--   uploaded_matches                one club's uploaded video of one match, with its facts and status
--   result_files                    addresses of one upload's big per-frame files in S3
--
-- The monthly limit (decisions 31-32, 37 / Website 40-41, 46):
--   a row is saved the moment a coach presses Upload ("uploading"); that row HOLDS a slot.
--   Saving checks the limit inside the database, one upload at a time per club (row lock),
--   and refuses with a message naming the plan. Cancel upload / the 7-day cleanup delete
--   the row, which gives the slot back. Analysis crashes never change the count (decision 34).
--
-- Writing: still no write rules for logged-in users; only Nova's server (secret key) saves rows.
-- Reading: a logged-in coach reads only his own club's uploads and files.
--
-- Sources:
--   row lock to serialise a check:  https://www.postgresql.org/docs/current/explicit-locking.html
--   payment day / 31st rule:        https://docs.stripe.com/billing/subscriptions/billing-cycle
--   reservation (hold) pattern:     https://specs.openstack.org/openstack/neutron-specs/specs/liberty/better-quotas.html
--   RLS helpers + performance:      https://supabase.com/docs/guides/troubleshooting/rls-performance-and-best-practices-Z5Jjwv

-- ---------- 1. payment day on customer_clubs ----------
-- customer_clubs is still empty, so the column can be required straight away.
alter table public.customer_clubs
  add column plan_started_on date not null;

-- ---------- 2. uploaded_matches ----------
create table public.uploaded_matches (
  upload_id      bigint generated always as identity primary key,
  club_id        bigint not null references public.customer_clubs (club_id),
  uploaded_by    uuid   not null references public.coaches (coach_id),     -- e.g. Hany (decision 38)
  home_team      bigint not null references public.teams (id),
  away_team      bigint not null references public.teams (id),
  match_date     date   not null,
  -- Zain's competitions list; empty = "Other" (e.g. a friendly). Decision 40.
  -- CHECK BEFORE APPLYING: type of public.competitions.id (assumed bigint, project was paused on 2026-12-10).
  competition_id bigint references public.competitions (id),
  home_goals     int    not null check (home_goals >= 0),                   -- typed by the coach (required)
  away_goals     int    not null check (away_goals >= 0),
  nova_team0     bigint references public.teams (id),                       -- filled at "Name teams"
  nova_team1     bigint references public.teams (id),
  uploaded_at    timestamptz not null default now(),                        -- when Upload was pressed
  status         text   not null default 'uploading'
                 check (status in ('uploading',      -- video still arriving; already holds a slot
                                   'uploaded',       -- whole video in S3, waiting in the queue
                                   'analysing',
                                   'name_teams',     -- coach says which real team is Nova team 0 / 1
                                   'ready',
                                   'failed',         -- "Failed - try again"
                                   'nova_fixing')),  -- 3 crashes: Nova's team is fixing it
  analysis_tries int    not null default 0 check (analysis_tries between 0 and 3),
  video_address  text,                                                      -- S3 key; emptied when deleted
  check (home_team <> away_team),
  check (nova_team0 is null or nova_team0 in (home_team, away_team)),
  check (nova_team1 is null or nova_team1 in (home_team, away_team)),
  check (nova_team0 is null or nova_team1 is null or nova_team0 <> nova_team1)
);
create index uploaded_matches_club_month_idx on public.uploaded_matches (club_id, uploaded_at);
create index uploaded_matches_uploaded_by_idx on public.uploaded_matches (uploaded_by);
create index uploaded_matches_status_idx on public.uploaded_matches (status);

-- ---------- 3. result_files ----------
create table public.result_files (
  upload_id  bigint not null references public.uploaded_matches (upload_id) on delete cascade,
  kind       text   not null,       -- e.g. 'players' (per-frame positions, Parquet)
  address    text   not null,       -- S3 key
  primary key (upload_id, kind)
);

-- ---------- rule: start of the club's current payment month ----------
-- Payment day 15 -> months 15 Jan-14 Feb, 15 Feb-14 Mar ...
-- Payment day 31 -> in a short month it falls on the last day (28 Feb), then 31 Mar again (Stripe).
create function private.payment_month_start(started_on date, today date)
returns date
language sql
immutable
set search_path = ''
as $$
  with this_month as (
    select date_trunc('month', today)::date as m
  ), candidates as (
    select make_date(extract(year from m)::int, extract(month from m)::int,
                     least(extract(day from started_on)::int,
                           extract(day from (m + interval '1 month - 1 day'))::int)) as this_c,
           (m - interval '1 month')::date as prev_m
      from this_month
  )
  select greatest(started_on,
           case when this_c <= today then this_c
                else make_date(extract(year from prev_m)::int, extract(month from prev_m)::int,
                               least(extract(day from started_on)::int,
                                     extract(day from (prev_m + interval '1 month - 1 day'))::int))
           end)
    from candidates
$$;

-- ---------- rule: monthly match limit, checked while saving ----------
create function private.check_monthly_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_started_on date;
  v_limit      int;
  v_plan_name  text;
  v_month_from date;
  v_used       int;
begin
  -- lock Al Ahly's club row: a second Upload in the same second waits here for the first
  select c.plan_started_on, p.matches_per_month, p.name
    into v_started_on, v_limit, v_plan_name
    from public.customer_clubs c
    join public.plans p on p.plan_id = c.plan_id
   where c.club_id = new.club_id
     for update of c;

  -- the club's payment month, counted in Cairo time
  v_month_from := private.payment_month_start(v_started_on, (now() at time zone 'Africa/Cairo')::date);

  select count(*) into v_used
    from public.uploaded_matches
   where club_id = new.club_id
     and (uploaded_at at time zone 'Africa/Cairo')::date >= v_month_from;

  if v_used >= v_limit then
    raise exception 'Your % plan allows % matches a month. You have used all % this month.',
      v_plan_name, v_limit, v_limit
      using errcode = 'P0001', hint = 'monthly_limit';
  end if;
  return new;
end;
$$;

create trigger uploaded_matches_monthly_limit
  before insert on public.uploaded_matches
  for each row execute function private.check_monthly_limit();

-- ---------- helper used by the reading rules ----------
create function private.my_upload_ids()
returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select upload_id from public.uploaded_matches
   where club_id in (select private.my_club_ids())
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_club_ids(), private.my_club_coach_ids(),
                          private.my_upload_ids() to authenticated;

-- ---------- reading rules (row-level security) ----------
alter table public.uploaded_matches enable row level security;
alter table public.result_files     enable row level security;

revoke all on public.uploaded_matches, public.result_files from anon;

create policy "Coaches read their club's uploads"
  on public.uploaded_matches for select to authenticated
  using (club_id in (select private.my_club_ids()));

create policy "Coaches read their club's result files"
  on public.result_files for select to authenticated
  using (upload_id in (select private.my_upload_ids()));
