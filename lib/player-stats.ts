import "server-only";

import { createClient } from "@/lib/supabase/server";
import { teamLogo } from "@/lib/opponents";
import { seasonStartYear, type LeagueValue, type SeasonValue } from "@/lib/leagues";
import { STAT_COLUMNS, type PlayerStatRow } from "@/lib/stats";

// Player statistics from the football-data schema (documentation/DB):
// player_competition_season_stats joined to players and teams, for one
// competition season (competitions.slug = league, start_year from season).

type Supabase = Awaited<ReturnType<typeof createClient>>;

const toSnake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

// PostgREST renames each snake_case column back to the camelCase StatKey.
const STAT_SELECT = STAT_COLUMNS.map((c) => `${c.key}:${toSnake(c.key)}`).join(",");

export const PLAYER_STATS_SELECT = `team_id,player:players!inner(name),team:teams!inner(name,source_id),${STAT_SELECT}`;

type Embedded = {
  team_id: number;
  player: { name: string };
  team: { name: string; source_id: number | null };
};

export function toStatRow(row: Embedded & Record<string, unknown>): PlayerStatRow {
  const { player, team, ...stats } = row;
  return {
    ...(stats as Record<string, number | null>),
    player_name: player.name,
    team_name: team.name,
    team_id: row.team_id,
    team_logo: teamLogo(team.source_id),
  } as PlayerStatRow;
}

// The competition_seasons.id for a league + season, or null if it isn't loaded.
export async function getCompetitionSeasonId(
  supabase: Supabase,
  league: LeagueValue,
  season: SeasonValue
): Promise<number | null> {
  const { data, error } = await supabase
    .from("competition_seasons")
    .select("id, competitions!inner(slug)")
    .eq("competitions.slug", league)
    .eq("start_year", seasonStartYear(season))
    .maybeSingle();
  if (error) console.error(`Season lookup failed for ${league} ${season}:`, error.message);
  return data?.id ?? null;
}

// Every row of a query, read in pages of 1000 (PostgREST's row cap).
export async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<{ rows: T[]; error: string | null }> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) return { rows, error: error.message };
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return { rows, error: null };
  }
}

// All player stat rows of a league season, optionally for one team.
export async function getSeasonPlayers(
  league: LeagueValue,
  season: SeasonValue,
  teamId?: number
): Promise<{ players: PlayerStatRow[]; error: string | null }> {
  const supabase = await createClient();
  const seasonId = await getCompetitionSeasonId(supabase, league, season);
  if (seasonId === null) return { players: [], error: null };

  const { rows, error } = await readAll((from, to) => {
    let q = supabase
      .from("player_competition_season_stats")
      .select(PLAYER_STATS_SELECT)
      .eq("competition_season_id", seasonId);
    if (teamId !== undefined) q = q.eq("team_id", teamId);
    return q.order("player_id").order("team_id").range(from, to).returns<(Embedded & Record<string, unknown>)[]>();
  });
  return { players: rows.map(toStatRow), error };
}

// One player by name (case-insensitive exact match) in a league season.
export async function findSeasonPlayer(
  league: LeagueValue,
  season: SeasonValue,
  name: string
): Promise<{ player: PlayerStatRow | null; error: string | null }> {
  const supabase = await createClient();
  const seasonId = await getCompetitionSeasonId(supabase, league, season);
  if (seasonId === null) return { player: null, error: null };

  const { data, error } = await supabase
    .from("player_competition_season_stats")
    .select(PLAYER_STATS_SELECT)
    .eq("competition_season_id", seasonId)
    .ilike("player.name", escapeLike(name))
    .order("minutes_played", { ascending: false, nullsFirst: false })
    .limit(1)
    .returns<(Embedded & Record<string, unknown>)[]>();
  return { player: data?.[0] ? toStatRow(data[0]) : null, error: error?.message ?? null };
}

export type PlayerSuggestion = { name: string; team: string; rating: number | null };

// Top-rated players of a league season, optionally narrowed by a name fragment.
export async function searchSeasonPlayers(
  league: LeagueValue,
  season: SeasonValue,
  q: string,
  limit: number
): Promise<{ players: PlayerSuggestion[]; error: string | null }> {
  const supabase = await createClient();
  const seasonId = await getCompetitionSeasonId(supabase, league, season);
  if (seasonId === null) return { players: [], error: null };

  let query = supabase
    .from("player_competition_season_stats")
    .select("rating, player:players!inner(name), team:teams!inner(name)")
    .eq("competition_season_id", seasonId)
    .order("rating", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (q) query = query.ilike("player.name", `%${escapeLike(q)}%`);

  const { data, error } = await query.returns<
    { rating: number | null; player: { name: string }; team: { name: string } }[]
  >();
  return {
    players: (data ?? []).map((r) => ({ name: r.player.name, team: r.team.name, rating: r.rating })),
    error: error?.message ?? null,
  };
}

// % and _ are wildcards in ILIKE; a typed name should match them literally.
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}
