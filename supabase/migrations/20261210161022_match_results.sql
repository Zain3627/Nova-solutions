-- Migration 4: Nova's match results (the 8 small result tables).
--
-- After Nova analyses Hany's upload of Al Ahly vs Zamalek, the worker saves the small results here,
-- one set per upload. The big per-frame files stay Parquet files in S3 (result_files, migration 2).
-- Columns follow the pipeline's own output tables (Tactical_Analysis models/schema.py and the
-- tactical/ outputs of main b275c36) and the agreed design (Database.pdf section 2, links 21-33):
--   roster                  one Nova player of the match (player_id, team 0/1, goalkeeper)
--   events                  one pass / shot / kickoff
--   attacks                 one possession spell
--   pressing_engagements    one defender pressing one ball carrier
--   pressing_chains         one pressing chain
--   progression_transitions one zone-to-zone move of a team
--   progression_zones       one pitch zone's use by a team
--   shape_summary           one team's average shape
-- The pipeline's match_id becomes upload_id. Team = Nova's team 0 / 1; the real team comes from
-- uploaded_matches.nova_team0 / nova_team1 (named by the coach at "Name teams").
-- Players are linked with two columns (upload_id, player_id), so a player of another upload can never match.
-- Deleting an upload deletes its results (on delete cascade).
--
-- Writing: only Nova's server / worker (secret key). Reading: a coach reads results of his club's uploads.

-- ---------- 1. roster ----------
create table public.roster (
  upload_id    bigint   not null references public.uploaded_matches (upload_id) on delete cascade,
  player_id    int      not null,
  team         smallint not null check (team in (0, 1)),
  gk           boolean  not null,
  first_frame  int      not null,
  last_frame   int      not null,
  frames_seen  int      not null,
  primary key (upload_id, player_id)
);

-- ---------- 2. events ----------
create table public.events (
  upload_id    bigint   not null references public.uploaded_matches (upload_id) on delete cascade,
  event_id     int      not null,
  type         text     not null check (type in ('pass', 'shot', 'kickoff')),
  team         smallint check (team in (0, 1)),
  player_id    int,                 -- empty for a TV-video shot (player unknown)
  receiver_id  int,                 -- teammate or intercepting opponent; empty = play stopped
  start_frame  int      not null,
  end_frame    int,
  start_x float8, start_y float8, end_x float8, end_y float8,   -- metres, centre of the pitch = 0, 0
  outcome      text check (outcome in ('complete', 'intercepted', 'stopped', 'off_target', 'on_target', 'goal')),
  method       text check (method in ('mit', 'closest', 'save', 'intercept', 'goal_line', 'video')),
  p            float8,              -- judge's / spotter's probability
  primary key (upload_id, event_id),
  foreign key (upload_id, player_id)   references public.roster (upload_id, player_id),
  foreign key (upload_id, receiver_id) references public.roster (upload_id, player_id)
);

-- ---------- 3. attacks ----------
create table public.attacks (
  upload_id      bigint   not null references public.uploaded_matches (upload_id) on delete cascade,
  attack_id      int      not null,
  team           smallint not null check (team in (0, 1)),
  half           smallint not null,
  start_frame    int      not null,
  end_frame      int      not null,
  duration_s     float8   not null,
  start_reason   text     not null check (start_reason in ('turnover', 'kickoff', 'restart', 'hole', 'video_start')),
  end_reason     text     not null check (end_reason in ('turnover', 'shot', 'out_of_play', 'hole', 'video_end')),
  n_passes       int      not null,
  success        boolean  not null,          -- ended in a shot
  shot_event_id  int,
  primary key (upload_id, attack_id),
  foreign key (upload_id, shot_event_id) references public.events (upload_id, event_id)
);

-- ---------- 4. pressing_engagements ----------
create table public.pressing_engagements (
  upload_id         bigint not null references public.uploaded_matches (upload_id) on delete cascade,
  engagement_no     int    not null,          -- row number in the pipeline's engagements file
  pp                text,                       -- pressed possession
  defender          int,
  carrier           int,
  team_att          smallint check (team_att in (0, 1)),
  f0 int, f1 int, n_frames int,
  goal_side_share   float8,
  since_turnover_s  float8,
  counter_press_3s  boolean,
  counter_press_5s  boolean,
  primary key (upload_id, engagement_no),
  foreign key (upload_id, defender) references public.roster (upload_id, player_id),
  foreign key (upload_id, carrier)  references public.roster (upload_id, player_id)
);

-- ---------- 5. pressing_chains ----------
create table public.pressing_chains (
  upload_id         bigint not null references public.uploaded_matches (upload_id) on delete cascade,
  chain_no          int    not null,          -- row number in the pipeline's chains file
  team_att          smallint check (team_att in (0, 1)),
  period            int,
  pps text, pp_f0 text,
  f0 int, last_f0 int, last_f1 int, last_pp_start int, first_pp_start int,
  outcome           text,
  outcome_frame     int,
  third             text,
  pressing_team     smallint check (pressing_team in (0, 1)),
  counter_press_3s  boolean,
  primary key (upload_id, chain_no)
);

-- ---------- 6. progression_transitions ----------
create table public.progression_transitions (
  upload_id    bigint   not null references public.uploaded_matches (upload_id) on delete cascade,
  team         smallint not null check (team in (0, 1)),
  from_zone    int      not null,
  to_zone      text     not null,             -- a zone number, or how the move ended
  count        int,
  probability  float8,
  primary key (upload_id, team, from_zone, to_zone)
);

-- ---------- 7. progression_zones ----------
create table public.progression_zones (
  upload_id  bigint   not null references public.uploaded_matches (upload_id) on delete cascade,
  team       smallint not null check (team in (0, 1)),
  zone       int      not null,
  usage      int,
  p_success  float8,
  primary key (upload_id, team, zone)
);

-- ---------- 8. shape_summary ----------
create table public.shape_summary (
  upload_id              bigint   not null references public.uploaded_matches (upload_id) on delete cascade,
  team                   smallint not null check (team in (0, 1)),
  line_height_abs_mean   float8,
  line_height_rel_mean   float8,
  team_length_mean       float8,
  team_width_mean        float8,
  ball_near_area_mean    float8,
  ball_near_spread_mean  float8,
  centroid_x_mean        float8,
  centroid_y_mean        float8,
  frames_used            int,
  frames_skipped         int,
  pct_ball_interpolated  float8,
  pct_deep4_imputed      float8,
  primary key (upload_id, team)
);

-- ---------- reading rules (row-level security) ----------
-- Every result table: a coach reads rows only of his club's uploads (helper from migration 2).
do $$
declare t text;
begin
  foreach t in array array['roster', 'events', 'attacks', 'pressing_engagements', 'pressing_chains',
                           'progression_transitions', 'progression_zones', 'shape_summary']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy %I on public.%I for select to authenticated '
                   'using (upload_id in (select private.my_upload_ids()))',
                   'Coaches read their club''s ' || t, t);
  end loop;
end $$;
