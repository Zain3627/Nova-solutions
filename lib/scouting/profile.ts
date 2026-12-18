import "server-only";

import { GROUPS, GROUP_ORDER, TEAM_STYLES, formatValue, searchable, traitsForPosition, isStyle } from "./catalogue";
import { ageReference, loadSeason, logoOf } from "./data";
import { percentile, scoreFromLevel, traitLevels } from "./levels";
import type { PreparedSeason } from "./prepare";
import { ageOn, buildContext } from "./engine";
import { POSITION_LABELS } from "./format";
import { isNum, toNumber, type Series } from "./stats";
import type { Position, Row } from "./types";

// One player's card for the profile and compare pages: facts plus every directional trait
// as "better than X% of his position" (all-league view, the same percentiles the search's
// insights use for traits that were not chosen).

export type TraitPercentile = { key: string; label: string; group: string; value_text: string; pct: number };

export type PlayerProfile = {
  player_id: number;
  name: string;
  position: Position;
  position_label: string;
  team_id: number;
  team_name: string;
  team_logo: string | null;
  competition: string;
  competition_name: string;
  age: number | null;
  foot: string | null;
  height_cm: number | null;
  market_value: number | null;
  country: string | null;
  minutes: number;
  appearances: number | null;
  traits: TraitPercentile[]; // in catalogue order
  team_style: Record<string, number | null>;
};

export function playerInfo(row: Row, season: number) {
  const age = ageOn(row.player_date_of_birth, ageReference(season));
  const num = (v: unknown) => (isNum(toNumber(v)) ? toNumber(v) : null);
  return {
    competition_name: String(row.competition_name ?? row.competition),
    team_logo: logoOf(row),
    age: isNum(age) ? Math.floor(age) : null,
    foot: (row.player_preferred_foot as string | null) ?? null,
    height_cm: num(row.player_height_cm),
    market_value: num(row.player_market_value),
    country: (row.player_country_name as string | null) ?? null,
  };
}

export async function getPlayerProfile(playerId: number, season: number): Promise<PlayerProfile | null> {
  const data = await loadSeason(season);
  const row = data.players.find((r) => toNumber(r.player_id) === playerId);
  if (!row) return null;
  const position = row.player_position as Position;
  const pool = data.players.filter((r) => r.player_position === position);
  const index = pool.indexOf(row);
  const cacheKey = `profile:${position}`;
  let ctx = data.contextCache.get(cacheKey) as ReturnType<typeof buildContext> | undefined;
  if (!ctx) {
    ctx = buildContext(pool, position, "all", {});
    data.contextCache.set(cacheKey, ctx);
  }
  const traits: TraitPercentile[] = [];
  for (const trait of traitsForPosition(position)) {
    if (isStyle(trait)) continue;
    // Risk traits (losses, errors, cards) are not in "others": rank them the same way, lower is better.
    const series = ctx.others.get(trait.key)?.[0] ?? riskPercentile(data, position, pool, trait.key);
    const pct = series?.[index];
    if (pct === undefined || !isNum(pct)) continue;
    traits.push({
      key: trait.key,
      label: trait.label,
      group: GROUPS[trait.category] ?? "Other",
      value_text: formatValue(searchable(trait.key), toNumber(row[`raw_${trait.key}`])),
      pct,
    });
  }
  traits.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group));
  const info = playerInfo(row, season);
  const teamStyle: Record<string, number | null> = {};
  for (const style of TEAM_STYLES) {
    const v = toNumber(row[`team_style_${style.key}`]);
    teamStyle[style.label] = isNum(v) ? Math.round(v) : null;
  }
  return {
    player_id: playerId,
    name: String(row.player_name),
    position,
    position_label: POSITION_LABELS[position],
    team_id: toNumber(row.team_id),
    team_name: String(row.team_name),
    team_logo: info.team_logo,
    competition: String(row.competition),
    competition_name: info.competition_name,
    age: info.age,
    foot: info.foot,
    height_cm: info.height_cm,
    market_value: info.market_value,
    country: info.country,
    minutes: toNumber(row.minutesPlayed),
    appearances: isNum(toNumber(row.appearances)) ? toNumber(row.appearances) : null,
    traits,
    team_style: teamStyle,
  };
}

// "Better than X%" for a lower-is-better risk trait (players tied at the best value share the
// same, honest percentile instead of all being "better than 100%").
function riskPercentile(data: PreparedSeason, position: Position, pool: Row[], key: string): Series {
  const cacheKey = `profile-risk:${position}:${key}`;
  let found = data.contextCache.get(cacheKey) as Series | undefined;
  if (!found) {
    found = percentile(scoreFromLevel(traitLevels(pool, key, "all").level, "lower"));
    data.contextCache.set(cacheKey, found);
  }
  return found;
}

// The quick-search list: [id, name, team, position letter, team logo], most minutes first.
export type IndexEntry = [number, string, string, Position, string | null];

export async function playerIndex(season: number): Promise<IndexEntry[]> {
  const data = await loadSeason(season);
  return [...data.players]
    .sort((a, b) => toNumber(b.minutesPlayed) - toNumber(a.minutesPlayed))
    .map((r) => [toNumber(r.player_id), String(r.player_name), String(r.team_name), r.player_position as Position, logoOf(r)]);
}
