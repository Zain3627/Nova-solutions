-- Migration 1: clubs, coaches and Nova staff (the login tables).
--
-- Builds 5 tables from Nova's agreed database design (database_pdf/Database.pdf,
-- website_pdf/Website.pdf decisions 22-36):
--   plans           subscription plans (numbers still open)
--   customer_clubs  a club paying for Nova, linked to its real team in Zain's teams table
--   coaches         one coach for life; coach_id = his Supabase login account ID
--   coach_clubs     one coach at one club (has_left, is_club_admin)
--   nova_staff      Nova team members who may open the staff-only page
--
-- Reading rules (row-level security): a logged-in coach sees only his own club(s).
-- Writing: no write rules for logged-in users yet, so only server code holding the
-- secret key can add clubs, invite coaches or mark a coach as left.
--
-- Follows Supabase docs:
--   helpers in a private (not exposed) schema, security definer + search_path = ''
--     https://supabase.com/docs/guides/database/postgres/row-level-security
--   (select auth.uid()) wrapper, "to authenticated", indexes on policy columns
--     https://supabase.com/docs/guides/troubleshooting/rls-performance-and-best-practices-Z5Jjwv
--   trigger on auth.users copying the email
--     https://supabase.com/docs/guides/database/prisma/prisma-troubleshooting

-- ---------- helper schema (not reachable through the website's data API) ----------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- ---------- 1. plans ----------
create table public.plans (
  plan_id            bigint generated always as identity primary key,
  name               text not null unique,
  months_video_kept  int  not null check (months_video_kept > 0),
  matches_per_month  int  not null check (matches_per_month > 0)
);

-- ---------- 2. customer_clubs ----------
create table public.customer_clubs (
  club_id  bigint generated always as identity primary key,
  name     text   not null,
  team_id  bigint not null unique references public.teams (id),   -- e.g. Al Ahly in Zain's teams
  plan_id  bigint not null references public.plans (plan_id)
);
create index customer_clubs_plan_id_idx on public.customer_clubs (plan_id);

-- ---------- 3. coaches ----------
-- coach_id is the Supabase login account ID; deleting the account deletes the coach row.
-- Passwords never live here: Supabase keeps them (scrambled) in auth.users.
create table public.coaches (
  coach_id  uuid primary key references auth.users (id) on delete cascade,
  name      text not null,
  email     text not null unique              -- copy of auth.users.email, kept fresh by a trigger
);

-- ---------- 4. coach_clubs ----------
create table public.coach_clubs (
  coach_id       uuid    not null references public.coaches (coach_id) on delete cascade,
  club_id        bigint  not null references public.customer_clubs (club_id),
  has_left       boolean not null default false,   -- left the club -> sees nothing of it
  is_club_admin  boolean not null default false,   -- may invite / mark coaches as left
  primary key (coach_id, club_id)
);
create index coach_clubs_club_id_idx on public.coach_clubs (club_id);

-- ---------- 5. nova_staff ----------
-- Added by hand in the Supabase dashboard; opens the staff-only "add a club" page.
create table public.nova_staff (
  staff_id  uuid primary key references auth.users (id) on delete cascade,
  name      text not null
);

-- ---------- rule: at most two active club admins per club (decision 30) ----------
create function private.check_two_admins()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_club_admin and not new.has_left then
    -- lock the club row so two invites at the same second can't both pass
    perform 1 from public.customer_clubs where club_id = new.club_id for update;
    if (select count(*) from public.coach_clubs
         where club_id = new.club_id
           and is_club_admin and not has_left
           and coach_id <> new.coach_id) >= 2 then
      raise exception 'club % already has two club admins', new.club_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger coach_clubs_two_admins
  before insert or update of is_club_admin, has_left, club_id on public.coach_clubs
  for each row execute function private.check_two_admins();

-- ---------- rule: coaches.email follows the login email (decision 28) ----------
create function private.copy_login_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.coaches set email = new.email where coach_id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.copy_login_email();

-- ---------- helpers used by the reading rules ----------
-- Clubs the logged-in coach is still part of (has_left = false).
create function private.my_club_ids()
returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select club_id from public.coach_clubs
   where coach_id = (select auth.uid()) and not has_left
$$;

-- Every coach who has ever been at one of those clubs (so the admin sees who left).
create function private.my_club_coach_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coach_id from public.coach_clubs
   where club_id in (select private.my_club_ids())
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_club_ids(), private.my_club_coach_ids() to authenticated;

-- ---------- reading rules (row-level security) ----------
alter table public.plans          enable row level security;
alter table public.customer_clubs enable row level security;
alter table public.coaches        enable row level security;
alter table public.coach_clubs    enable row level security;
alter table public.nova_staff     enable row level security;

-- visitors who are not logged in get nothing at all
revoke all on public.plans, public.customer_clubs, public.coaches,
              public.coach_clubs, public.nova_staff from anon;

create policy "Logged-in users can read plans"
  on public.plans for select to authenticated
  using (true);

create policy "Coaches read their own clubs"
  on public.customer_clubs for select to authenticated
  using (club_id in (select private.my_club_ids()));

create policy "Coaches read themselves and their club's coaches"
  on public.coaches for select to authenticated
  using (coach_id = (select auth.uid())
         or coach_id in (select private.my_club_coach_ids()));

create policy "Coaches read their club's memberships"
  on public.coach_clubs for select to authenticated
  using (coach_id = (select auth.uid())
         or club_id in (select private.my_club_ids()));

create policy "Staff read their own staff row"
  on public.nova_staff for select to authenticated
  using (staff_id = (select auth.uid()));
