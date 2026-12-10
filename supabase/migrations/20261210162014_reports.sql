-- Migration 5: reports and their clips.
--
-- Hany asks for a report on Zamalek from matches 3, 5 and 7. The report itself is ONE FILE in S3
-- (its text, charts and layout are decided by the report makers); Supabase keeps only:
--   reports         one report: club, team it is about, who asked, status, the file's S3 address
--   report_matches  which uploaded matches the report used (3, 5, 7)
--   clips           one short video clip cut from an uploaded match (kept after the full video is deleted)
--   report_clips    which clips a report shows; one clip can appear in several reports
-- Database.pdf decisions 13, 15, 41, 42 / Website.pdf decision 48.
--
-- Safety: a report may only use its own club's matches and clips (checked while saving).
-- Writing: only Nova's server (secret key). Reading: a coach reads his club's reports and clips.

-- ---------- 1. reports ----------
create table public.reports (
  report_id      bigint generated always as identity primary key,
  club_id        bigint not null references public.customer_clubs (club_id),
  about_team_id  bigint not null references public.teams (id),       -- opponent or the club's own team
  created_by     uuid   not null references public.coaches (coach_id),
  created_at     timestamptz not null default now(),
  status         text   not null default 'writing' check (status in ('writing', 'ready', 'failed')),
  file_address   text,                                                -- S3 key of the report file
  check (status <> 'ready' or file_address is not null)               -- a ready report always has its file
);
create index reports_club_id_idx       on public.reports (club_id);
create index reports_about_team_id_idx on public.reports (about_team_id);
create index reports_created_by_idx    on public.reports (created_by);

-- ---------- 2. report_matches ----------
create table public.report_matches (
  report_id  bigint not null references public.reports (report_id) on delete cascade,
  upload_id  bigint not null references public.uploaded_matches (upload_id),
  primary key (report_id, upload_id)
);
create index report_matches_upload_id_idx on public.report_matches (upload_id);

-- ---------- 3. clips ----------
create table public.clips (
  clip_id    bigint generated always as identity primary key,
  club_id    bigint not null references public.customer_clubs (club_id),
  upload_id  bigint not null references public.uploaded_matches (upload_id),
  start_s    real   not null check (start_s >= 0),
  end_s      real   not null,
  address    text   not null,                                         -- S3 key of the clip
  check (end_s > start_s)
);
create index clips_club_id_idx   on public.clips (club_id);
create index clips_upload_id_idx on public.clips (upload_id);

-- ---------- 4. report_clips ----------
create table public.report_clips (
  report_id  bigint not null references public.reports (report_id) on delete cascade,
  clip_id    bigint not null references public.clips (clip_id),
  primary key (report_id, clip_id)
);
create index report_clips_clip_id_idx on public.report_clips (clip_id);

-- ---------- rule: everything in a report belongs to the same club ----------
create function private.check_same_club()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_club bigint;
  v_other bigint;
begin
  if tg_table_name = 'clips' then
    v_club := new.club_id;
    select club_id into v_other from public.uploaded_matches where upload_id = new.upload_id;
  else
    select club_id into v_club from public.reports where report_id = new.report_id;
    if tg_table_name = 'report_matches' then
      select club_id into v_other from public.uploaded_matches where upload_id = new.upload_id;
    else
      select club_id into v_other from public.clips where clip_id = new.clip_id;
    end if;
  end if;
  if v_club is distinct from v_other then
    raise exception 'a report can only use its own club''s matches and clips';
  end if;
  return new;
end;
$$;

create trigger clips_same_club          before insert or update on public.clips
  for each row execute function private.check_same_club();
create trigger report_matches_same_club before insert or update on public.report_matches
  for each row execute function private.check_same_club();
create trigger report_clips_same_club   before insert or update on public.report_clips
  for each row execute function private.check_same_club();

-- ---------- helper used by the reading rules ----------
create function private.my_report_ids()
returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select report_id from public.reports
   where club_id in (select private.my_club_ids())
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_club_ids(), private.my_club_coach_ids(),
                          private.my_upload_ids(), private.my_report_ids() to authenticated;

-- ---------- reading rules (row-level security) ----------
alter table public.reports        enable row level security;
alter table public.report_matches enable row level security;
alter table public.clips          enable row level security;
alter table public.report_clips   enable row level security;

revoke all on public.reports, public.report_matches, public.clips, public.report_clips from anon;

create policy "Coaches read their club's reports"
  on public.reports for select to authenticated
  using (club_id in (select private.my_club_ids()));

create policy "Coaches read which matches their reports used"
  on public.report_matches for select to authenticated
  using (report_id in (select private.my_report_ids()));

create policy "Coaches read their club's clips"
  on public.clips for select to authenticated
  using (club_id in (select private.my_club_ids()));

create policy "Coaches read which clips their reports show"
  on public.report_clips for select to authenticated
  using (report_id in (select private.my_report_ids()));
