import "server-only";

import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { teamLogo } from "@/lib/opponents";
import { SAMPLE_SOURCES } from "./catalogue";
import { prepareSeason, type PreparedSeason } from "./prepare";
import { toNumber } from "./stats";
import type { Row } from "./types";

// Reads the scouting tables (port of search/supabase.py). The rows are the same
// table PLAYERS_SQL builds there: scouting_players joined with the statistics row it
// extends, players, teams, competitions and current squads, with the Python column names.
//
// The scouting tables are readable by anyone (RLS select policies) and change only when
// the scouting pipeline runs, so one season is read once and kept in memory for an hour.

const CACHE_MS = 60 * 60 * 1000;
const PAGE_SIZE = 400;

export const TEXT_COLUMNS = new Set([
  "player_name", "player_slug", "team_name", "competition", "competition_name", "player_position",
  "player_preferred_foot", "player_country_name", "player_date_of_birth",
]);

const STATS_SAMPLES = Object.entries(SAMPLE_SOURCES).filter(([, s]) => s.table === "stats");
const STORED_SAMPLES = Object.entries(SAMPLE_SOURCES).filter(([, s]) => s.table === "scouting");

const STATS_COLUMNS: Record<string, string> = {
  minutes_played: "minutesPlayed", appearances: "appearances", matches_started: "matchesStarted",
  error_lead_to_goal: "errorLeadToGoal", red_cards: "redCards", aerial_lost: "aerialLost", duel_lost: "duelLost",
  ...Object.fromEntries(STATS_SAMPLES.map(([source, s]) => [s.column, source])),
};

const SELECT =
  "*, stats:player_competition_season_stats!scouting_players_stats_fkey(" +
  Object.keys(STATS_COLUMNS).join(",") +
  ",player:players(name,slug,date_of_birth,height_cm,preferred_foot,country,membership:player_team_memberships(market_value))" +
  ",team:teams(name,source_id))";

type Embedded = Record<string, unknown> & {
  stats: Record<string, unknown> & {
    player: { name: string; slug: string; date_of_birth: string | null; height_cm: number | null; preferred_foot: string | null; country: string | null; membership: { market_value: number | null } | { market_value: number | null }[] | null };
    team: { name: string; source_id: number | null };
  };
};

type CompetitionSeason = { id: number; start_year: number; competition: { slug: string; name: string } };

let client: SupabaseClient | null = null;

function supabase(): SupabaseClient {
  client ??= createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export function scoutingClient(): SupabaseClient {
  return supabase();
}

async function competitionSeasons(): Promise<CompetitionSeason[]> {
  const { data, error } = await supabase()
    .from("competition_seasons")
    .select("id,start_year,competition:competitions!inner(slug,name)")
    .returns<CompetitionSeason[]>();
  if (error) throw new Error(`Cannot read competition seasons: ${error.message}`);
  return data ?? [];
}

// Seasons (start years) that have scouting rows, newest first.
let seasonsCache: { at: number; value: Promise<number[]> } | null = null;

export function availableSeasons(): Promise<number[]> {
  if (!seasonsCache || Date.now() - seasonsCache.at > CACHE_MS) {
    const value = (async () => {
      const seasons = await competitionSeasons();
      const years = [...new Set(seasons.map((s) => s.start_year))].sort((a, b) => b - a);
      const found: number[] = [];
      for (const year of years) {
        const ids = seasons.filter((s) => s.start_year === year).map((s) => s.id);
        const { count, error } = await supabase()
          .from("scouting_players")
          .select("player_id", { count: "exact", head: true })
          .in("competition_season_id", ids);
        if (error) throw new Error(`Cannot read scouting players: ${error.message}`);
        if (count) found.push(year);
      }
      return found;
    })();
    value.catch(() => (seasonsCache = null));
    seasonsCache = { at: Date.now(), value };
  }
  return seasonsCache.value;
}

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function toRow(raw: Embedded, season: CompetitionSeason): Row {
  const { stats, ...scouting } = raw;
  const { player, team, ...statValues } = stats;
  const row: Row = {};
  for (const [column, value] of Object.entries(scouting)) {
    if (column === "position") row.player_position = value as string;
    else row[column] = toNumber(value);
  }
  for (const [source, sample] of STORED_SAMPLES) {
    row[source] = row[sample.column] as number;
    delete row[sample.column];
  }
  for (const [column, value] of Object.entries(statValues)) row[STATS_COLUMNS[column] ?? column] = toNumber(value);
  row.start_year = season.start_year;
  row.player_name = player.name;
  row.player_slug = player.slug;
  row.player_date_of_birth = player.date_of_birth;
  row.player_height_cm = toNumber(player.height_cm);
  row.player_preferred_foot = player.preferred_foot;
  row.player_country_name = player.country;
  row.player_market_value = toNumber(one(player.membership)?.market_value ?? null);
  row.team_name = team.name;
  row.team_source_id = toNumber(team.source_id);
  row.competition = season.competition.slug;
  row.competition_name = season.competition.name;
  return row;
}

// season_players: every scouting row of a season (start year).
export async function seasonPlayers(season: number): Promise<Row[]> {
  const seasons = (await competitionSeasons()).filter((s) => s.start_year === season);
  if (seasons.length === 0) return [];
  const byId = new Map(seasons.map((s) => [s.id, s]));
  const ids = [...byId.keys()];
  // Pages of 400 rows read in parallel: one page of the wide joined rows stays well under
  // the API's statement timeout.
  const { count, error: countError } = await supabase()
    .from("scouting_players")
    .select("player_id", { count: "exact", head: true })
    .in("competition_season_id", ids);
  if (countError) throw new Error(`Cannot read scouting players: ${countError.message}`);
  const pages = await Promise.all(
    Array.from({ length: Math.ceil((count ?? 0) / PAGE_SIZE) }, (_, page) =>
      supabase()
        .from("scouting_players")
        .select(SELECT)
        .in("competition_season_id", ids)
        .order("player_id")
        .order("team_id")
        .order("competition_season_id")
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
        .returns<Embedded[]>()
    )
  );
  const rows: Embedded[] = [];
  for (const { data, error } of pages) {
    if (error) throw new Error(`Cannot read scouting players: ${error.message}`);
    rows.push(...(data ?? []));
  }
  return rows.map((r) => toRow(r, byId.get(Number(r.competition_season_id))!));
}

// load_season, kept in memory: the prepared season the search engine works on.
const seasonCache = new Map<number, { at: number; value: Promise<PreparedSeason> }>();

export function loadSeason(season: number): Promise<PreparedSeason> {
  const cached = seasonCache.get(season);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  const value = seasonPlayers(season).then((rows) => {
    if (rows.length === 0) throw new Error(`No scouting players for season ${season}; run the scouting pipeline first.`);
    return prepareSeason(rows);
  });
  value.catch(() => seasonCache.delete(season));
  seasonCache.set(season, { at: Date.now(), value });
  return value;
}

export const logoOf = (row: Row) => teamLogo(Number.isNaN(row.team_source_id as number) ? null : (row.team_source_id as number));

// The date ages are measured on: the end of the season (30 June of the next year).
export const ageReference = (season: number) => `${season + 1}-06-30`;
