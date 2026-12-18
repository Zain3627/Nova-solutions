import "server-only";

import { ageReference, loadSeason, logoOf, scoutingClient } from "./data";
import { ageOn } from "./engine";
import { isNum, toNumber } from "./stats";
import type { Row, SimilarPlayer } from "./types";

// Player similarity (port of the Streamlit similarity page). The ranking is the database
// function similar_players: same position, own club excluded, weighted cosines of the
// centred player, team and league vectors. The foot filter and the player facts are added here.

const KNOWN_FEET = ["Left", "Right", "Both"];

// Same preferred foot; "Both" matches either side; unknown candidates never match.
export function footMatches(queryFoot: string, candidateFoot: string | null): boolean {
  if (!candidateFoot || !KNOWN_FEET.includes(candidateFoot)) return false;
  return queryFoot === "Both" || candidateFoot === queryFoot || candidateFoot === "Both";
}

export type FootFilter = { state: "off" | "applied" | "unknown"; foot: string | null };

export type SimilarResult = { players: SimilarPlayer[]; foot: FootFilter; total: number };

export type SimilarityWeights = { player: number; team: number; league: number };

type RpcRow = { player_id: number; score: number; cos_player: number; cos_team: number; cos_league: number };

// Every same-position candidate with its three cosines, from the database function (which
// orders them by its own fixed weights). Kept for 10 minutes, so re-weighting or showing more
// players does not ask the database again.
const CANDIDATES_MS = 10 * 60 * 1000;
const candidateCache = new Map<string, { at: number; value: Promise<RpcRow[]> }>();

function candidates(playerId: number, season: number): Promise<RpcRow[]> {
  const key = `${season}:${playerId}`;
  const cached = candidateCache.get(key);
  if (cached && Date.now() - cached.at < CANDIDATES_MS) return cached.value;
  const value = (async () => {
    const { data, error } = await scoutingClient().rpc("similar_players", { p_player: playerId, p_year: season, p_limit: 10000 });
    if (error) throw new Error(`Similarity failed: ${error.message}`);
    return (data ?? []) as RpcRow[];
  })();
  value.catch(() => candidateCache.delete(key));
  if (candidateCache.size > 500) candidateCache.clear();
  candidateCache.set(key, { at: Date.now(), value });
  return value;
}

// The coach's own weights (any non-negative numbers; they are scaled to add up to 1).
// Without them the database function's ranking is used as it is.
function reweight(rows: RpcRow[], weights: SimilarityWeights): RpcRow[] {
  const total = weights.player + weights.team + weights.league;
  if (!(total > 0)) return rows;
  const w = { player: weights.player / total, team: weights.team / total, league: weights.league / total };
  return rows
    .map((r) => ({ ...r, score: w.player * r.cos_player + w.team * r.cos_team + w.league * r.cos_league }))
    .sort((a, b) => b.score - a.score || a.player_id - b.player_id);
}

export async function getSimilarPlayers(
  playerId: number,
  season: number,
  options: { limit?: number; sameFoot?: boolean; weights?: SimilarityWeights | null } = {}
): Promise<SimilarResult> {
  const { limit = 15, sameFoot = true, weights = null } = options;
  const data = await loadSeason(season);
  const byId = new Map<number, Row>();
  for (const row of data.players) if (!byId.has(toNumber(row.player_id))) byId.set(toNumber(row.player_id), row);
  const reference = byId.get(playerId);
  if (!reference) return { players: [], foot: { state: "off", foot: null }, total: 0 };

  const all = await candidates(playerId, season);
  const ranked = weights ? reweight(all, weights) : all;
  let results = ranked.map((r) => ({ r, row: byId.get(Number(r.player_id)) ?? null }));
  let foot: FootFilter = { state: "off", foot: null };
  if (sameFoot && reference.player_position === "D") {
    const referenceFoot = reference.player_preferred_foot as string | null;
    if (referenceFoot && KNOWN_FEET.includes(referenceFoot)) {
      results = results.filter(({ row }) => footMatches(referenceFoot, (row?.player_preferred_foot as string | null) ?? null));
      foot = { state: "applied", foot: referenceFoot };
    } else {
      foot = { state: "unknown", foot: null };
    }
  }
  const at = ageReference(season);
  const players = results.slice(0, limit).map(({ r, row }, i): SimilarPlayer => {
    const age = row ? ageOn(row.player_date_of_birth, at) : NaN;
    const value = row ? toNumber(row.player_market_value) : NaN;
    return {
      rank: i + 1,
      player_id: Number(r.player_id),
      player_name: String(row?.player_name ?? "Unknown player"),
      team_name: String(row?.team_name ?? ""),
      team_logo: row ? logoOf(row) : null,
      competition: String(row?.competition ?? ""),
      competition_name: String(row?.competition_name ?? ""),
      foot: (row?.player_preferred_foot as string | null) ?? null,
      age: isNum(age) ? Math.floor(age) : null,
      market_value: isNum(value) ? value : null,
      minutes: row ? toNumber(row.minutesPlayed) : 0,
      score: r.score,
      cos_player: r.cos_player,
      cos_team: r.cos_team,
      cos_league: r.cos_league,
    };
  });
  return { players, foot, total: results.length };
}
