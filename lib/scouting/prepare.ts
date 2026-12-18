// Load-time preparation of a season (port of search/supabase.load_season and the
// parts of search/data.py and scouting/traits.py it uses).

import { ALL_BY_KEY, PHYSICAL_COVERAGE_THRESHOLD, PHYSICAL_TRAITS, SEARCHABLE, TEAM_STYLES } from "./catalogue";
import { groupIndices, groupTransform, isNum, median, nunique, pearson, quantile, rank, toNumber, type Series } from "./stats";
import type { Position, Row } from "./types";

const MIN_LINK_PAIRS = 30;
const ZERO_SHOT_TRAITS = ["expected_goals_per90", "goals_minus_xg_per90"];
const PRIOR_QUANTILE = 0.25;

export type Links = Record<string, Record<string, Record<string, number>>>; // position -> trait -> style -> rho

export type PreparedSeason = {
  players: Row[];
  physicalUnavailable: Set<string>;
  links: Links;
  contextCache: Map<string, unknown>; // the engine's per (position, view) context
};

export const column = (rows: Row[], name: string): Series => rows.map((r) => toNumber(r[name]));
export const keys = (rows: Row[], name: string) => rows.map((r) => r[name]);

// scouting/traits._robust_scale
function robustScale(values: Series): Series {
  const available = values.filter(isNum);
  if (available.length === 0) return values.map(() => NaN);
  const center = median(available);
  let scale = quantile(available, 0.75) - quantile(available, 0.25);
  if (!Number.isFinite(scale) || scale === 0) scale = 1.4826 * median(available.map((v) => Math.abs(v - center)));
  if (!Number.isFinite(scale) || scale === 0) return values.map((v) => (isNum(v) ? 0 : NaN));
  return values.map((v) => (isNum(v) ? Math.min(3, Math.max(-3, (v - center) / scale)) : NaN));
}

// scouting/traits._shrink_to_cohort: shrink toward the group median with a Q25 opportunity prior per position.
function shrinkToCohort(values: Series, opportunities: Series, rows: Row[], groupKeys: unknown[]): Series {
  const medians = groupTransform(values, groupKeys, (g) => {
    const m = median(g);
    return g.map(() => m);
  });
  const sample = opportunities.map((v) => (isNum(v) ? Math.max(v, 0) : NaN));
  const usable = sample.map((s, i) => (isNum(values[i]) && s > 0 ? s : NaN));
  const priors = groupTransform(usable, keys(rows, "player_position"), (g) => {
    const q = quantile(g, PRIOR_QUANTILE);
    return g.map(() => q);
  });
  return values.map((v, i) => {
    if (!isNum(v)) return NaN;
    const weight = sample[i] / (sample[i] + priors[i]);
    return weight * v + (1 - weight) * medians[i];
  });
}

function compositeKeys(rows: Row[], groupColumns: string[]): unknown[] {
  return groupColumns.length === 1
    ? keys(rows, groupColumns[0])
    : rows.map((r) => JSON.stringify(groupColumns.map((c) => r[c])));
}

// search/data.pooled_level: shrink to the group median, robust scale (±3), 50 + 50·tanh.
export function pooledLevel(rows: Row[], key: string, groupColumns: string[] = ["player_position"]): Series {
  const trait = ALL_BY_KEY.get(key)!;
  const raw = column(rows, `raw_${key}`);
  const sample = column(rows, rows.length && trait.sample in rows[0] ? trait.sample : "minutesPlayed");
  const groupKeys = compositeKeys(rows, groupColumns);
  const adjusted = shrinkToCohort(raw, sample, rows, groupKeys);
  const scaled = groupTransform(adjusted, groupKeys, robustScale);
  return scaled.map((v) => 50 + 50 * Math.tanh(v));
}

// Operation 3: no shots means 0 xG (and 0 goals − xG); recompute those two pooled levels.
export function fixZeroShotPlayers(input: Row[]): Row[] {
  const players = input.map((r) => ({ ...r }));
  if (players.length === 0 || !("totalShots" in players[0])) return players;
  const outfield = players.map((r) => r.player_position !== "G");
  const noShots = players.map((r, i) => outfield[i] && toNumber(r.totalShots) === 0);
  let changed = false;
  for (const key of ZERO_SHOT_TRAITS) {
    const raw = `raw_${key}`;
    if (!(raw in players[0])) continue;
    players.forEach((r, i) => {
      if (noShots[i] && !isNum(toNumber(r[raw]))) {
        r[raw] = 0;
        changed = true;
      }
    });
  }
  if (changed) {
    for (const key of ZERO_SHOT_TRAITS) {
      if (!(`raw_${key}` in players[0])) continue;
      const level = pooledLevel(players, key);
      players.forEach((r, i) => (r[`trait_level_${key}`] = outfield[i] ? level[i] : NaN));
    }
  }
  return players;
}

// Operation 4: leagues where under 50% of outfield players have physical tracking.
export function physicalUnavailableLeagues(players: Row[]): Set<string> {
  const name = `raw_${PHYSICAL_TRAITS[0]}`;
  const out = new Set<string>();
  if (players.length === 0 || !(name in players[0])) return out;
  const outfield = players.filter((r) => r.player_position !== "G");
  for (const [competition, indices] of groupIndices(keys(outfield, "competition"))) {
    const covered = indices.filter((i) => isNum(toNumber(outfield[i][name]))).length;
    if (covered / indices.length < PHYSICAL_COVERAGE_THRESHOLD) out.add(competition);
  }
  return out;
}

// Per-90 counts for the extra risks, and the share of appearances started.
export function addExtraRiskColumns(input: Row[]): Row[] {
  return input.map((source) => {
    const r = { ...source };
    const per90 = 90 / toNumber(r.minutesPlayed);
    r.extra_errors_to_goal_per90 = toNumber(r.errorLeadToGoal) * per90;
    r.extra_red_cards_per90 = toNumber(r.redCards) * per90;
    const aerial = toNumber(r.aerialLost);
    r.extra_aerial_lost_per90 = aerial * per90;
    const ground = toNumber(r.duelLost) - aerial;
    r.extra_ground_lost_per90 = (isNum(ground) ? Math.max(ground, 0) : NaN) * per90;
    const appearances = toNumber(r.appearances);
    r.extra_start_share = toNumber(r.matchesStarted) / (appearances > 0 ? appearances : NaN);
    return r;
  });
}

// Spearman rho per position between each searchable trait and each team style percentile.
export function styleLinks(players: Row[]): Links {
  const styles = TEAM_STYLES.map((s) => `team_style_${s.key}`).filter((c) => players.length && c in players[0]);
  const links: Links = {};
  if (styles.length === 0) return links;
  for (const [position, indices] of groupIndices(keys(players, "player_position"))) {
    const group = indices.map((i) => players[i]);
    const styleRanks = Object.fromEntries(styles.map((s) => [s, rank(column(group, s))]));
    for (const trait of SEARCHABLE) {
      const name = `raw_${trait.key}`;
      if (!trait.positions.includes(position as Position) || !(name in group[0])) continue;
      const values = column(group, name);
      if (values.filter(isNum).length < MIN_LINK_PAIRS || nunique(values) < 3) continue;
      const valueRanks = rank(values);
      const rho: Record<string, number> = {};
      for (const style of styles) {
        const r = pearson(valueRanks, styleRanks[style]);
        if (isNum(r)) rho[style.replace(/^team_style_/, "")] = r;
      }
      (links[position] ??= {})[trait.key] = rho;
    }
  }
  return links;
}

// load_season: the same preparation as the 2025 file loader.
export function prepareSeason(rows: Row[]): PreparedSeason {
  let players = fixZeroShotPlayers(rows);
  const physicalUnavailable = physicalUnavailableLeagues(players);
  players = addExtraRiskColumns(players);
  for (const r of players) {
    r.extra_team_minutes_share = toNumber(r.minutesPlayed) / (toNumber(r.team_matches_played) * 90);
  }
  return { players, physicalUnavailable, links: styleLinks(players), contextCache: new Map() };
}
