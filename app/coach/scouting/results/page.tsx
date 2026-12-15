import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  COACH_LEAGUES,
  CURRENT_SEASON,
  isLeagueValue,
  type LeagueValue,
} from "@/lib/leagues";
import {
  POSITIONS,
  FEET,
  isPosition,
  isFoot,
  ageFromDob,
  type PlayerPosition,
} from "@/lib/players-bio";
import { getCompetitionSeasonId, readAll } from "@/lib/player-stats";
import { Coach } from "@/components/coach/coach";
import coachStyles from "../../coach.module.css";
import styles from "./results.module.css";

const SEASON = CURRENT_SEASON;
const RESULT_LIMIT = 24;

type Row = {
  player_id: number;
  team_id: number;
  rating: number | null;
  matchesStarted: number | null;
  player: { name: string; position: PlayerPosition | null; date_of_birth: string | null };
  team: { name: string };
};

export default async function ScoutingResultsPage({
  searchParams,
}: {
  searchParams: Promise<{
    league?: string;
    position?: string;
    foot?: string;
    ageMin?: string;
    ageMax?: string;
    minRating?: string;
    sort?: string;
  }>;
}) {
  const sp = await searchParams;
  const league: LeagueValue = isLeagueValue(sp.league ?? "") ? (sp.league as LeagueValue) : "premier_league";
  const position = isPosition(sp.position ?? "") ? sp.position! : "";
  const foot = isFoot(sp.foot ?? "") ? sp.foot! : "";
  const ageMin = Number(sp.ageMin) || null;
  const ageMax = Number(sp.ageMax) || null;
  const minRating = Number(sp.minRating) || null;
  const sort = sp.sort === "age" ? "age" : "rating";

  const supabase = await createClient();
  const seasonId = await getCompetitionSeasonId(supabase, league, SEASON);

  // Stats rows of the season joined to each player's bio (players table);
  // position and foot filters run in the database.
  const { rows, error: loadError } =
    seasonId === null
      ? { rows: [] as Row[], error: null }
      : await readAll<Row>((from, to) => {
          let q = supabase
            .from("player_competition_season_stats")
            .select(
              "player_id, team_id, rating, matchesStarted:matches_started, player:players!inner(name, position, date_of_birth, preferred_foot), team:teams!inner(name)"
            )
            .eq("competition_season_id", seasonId);
          if (position) q = q.eq("player.position", position);
          if (foot) q = q.eq("player.preferred_foot", foot);
          return q.order("player_id").order("team_id").range(from, to).returns<Row[]>();
        });
  if (loadError) console.error("Scouting results lookup failed:", loadError);

  let results = rows.map((r) => ({
    player_id: r.player_id,
    team_id: r.team_id,
    player_name: r.player.name,
    team_name: r.team.name,
    player_position: r.player.position,
    rating: r.rating,
    matchesStarted: r.matchesStarted,
    age: ageFromDob(r.player.date_of_birth),
  }));

  if (ageMin !== null) results = results.filter((r) => r.age !== null && r.age >= ageMin);
  if (ageMax !== null) results = results.filter((r) => r.age !== null && r.age <= ageMax);
  if (minRating !== null) results = results.filter((r) => (r.rating ?? 0) >= minRating);

  results.sort((a, b) =>
    sort === "age"
      ? (a.age ?? 999) - (b.age ?? 999)
      : (b.rating ?? 0) - (a.rating ?? 0)
  );

  const total = results.length;
  const shown = results.slice(0, RESULT_LIMIT);

  function profileHref(name: string) {
    const params = new URLSearchParams({ name, league, season: SEASON });
    return `/coach/scouting/profile?${params.toString()}`;
  }

  return (
    <div className={coachStyles.page}>
      <header className={coachStyles.topbar}>
        <div><span>RECRUITMENT LAB</span><h1>Scouting results</h1></div>
        <Link href="/coach/scouting" className={coachStyles.backLink} aria-label="Back to scouting">←</Link>
      </header>

      <form method="get" className={styles.filterBar}>
        <label>
          <span>League</span>
          <select name="league" defaultValue={league}>
            {COACH_LEAGUES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <label>
          <span>Position</span>
          <select name="position" defaultValue={position}>
            <option value="">Any position</option>
            {POSITIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </label>
        <label>
          <span>Preferred foot</span>
          <select name="foot" defaultValue={foot}>
            <option value="">Any foot</option>
            {FEET.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label>
          <span>Age min</span>
          <input type="number" name="ageMin" min={14} max={45} defaultValue={sp.ageMin ?? ""} placeholder="e.g. 18" />
        </label>
        <label>
          <span>Age max</span>
          <input type="number" name="ageMax" min={14} max={45} defaultValue={sp.ageMax ?? ""} placeholder="e.g. 27" />
        </label>
        <label>
          <span>Min rating</span>
          <input type="number" name="minRating" step={0.1} min={0} max={10} defaultValue={sp.minRating ?? ""} placeholder="e.g. 7.0" />
        </label>
        <label>
          <span>Sort by</span>
          <select name="sort" defaultValue={sort}>
            <option value="rating">Rating (highest)</option>
            <option value="age">Age (youngest)</option>
          </select>
        </label>
        <button type="submit">SEARCH →</button>
      </form>

      {loadError && (
        <p className={styles.warning}>Something went wrong loading results — try again or adjust your filters.</p>
      )}

      {!loadError && total === 0 && (
        <section className={coachStyles.activityPanel}>
          <div>
            <span className={coachStyles.kicker}>NO MATCHES</span>
            <h3>No players match these filters</h3>
            <p>Try widening the age range or clearing a filter.</p>
          </div>
          <Coach pose="shrug" height={200} />
        </section>
      )}

      {total > 0 && (
        <>
          <p className={styles.resultCount}>
            {total} player{total === 1 ? "" : "s"} match{total === 1 ? "es" : ""}
            {total > RESULT_LIMIT ? ` — showing the top ${RESULT_LIMIT}, refine filters to narrow further` : ""}
          </p>
          <div className={styles.grid}>
            {shown.map((player) => (
              <Link key={`${player.player_id}-${player.team_id}`} href={profileHref(player.player_name)} className={styles.card}>
                <div className={styles.avatar}>{player.player_name.slice(0, 1).toUpperCase()}</div>
                <h3>{player.player_name}</h3>
                <p className={styles.team}>{player.team_name}</p>
                <div className={styles.meta}>
                  <span>{player.player_position ? POSITIONS.find((p) => p.value === player.player_position)?.label : "—"}</span>
                  <span>{player.age ?? "—"} yrs</span>
                </div>
                <div className={styles.chips}>
                  <span><b>{player.rating?.toFixed(2) ?? "—"}</b>RATING</span>
                  <span><b>{player.matchesStarted ?? "—"}</b>STARTS</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
