// Coach trait search: one position, any traits, 1–5 weights, ranked players with insights
// (port of search/engine.py).

import {
  EXTRA_RISKS, PHYSICAL_TRAITS, POSITION_NAMES, POSITIONS, SAMPLE_WORDS, SEARCHABLE_BY_KEY, formatValue,
  hiddenRisksFor, isRatio, isStyle, searchable, traitsForPosition,
} from "./catalogue";
import { playerInsights, searchNotes, type SearchContext } from "./insights";
import { percentile, percentileAtOrBelow, scoreFromLevel, traitLevels, VIEWS } from "./levels";
import { column, keys, type PreparedSeason } from "./prepare";
import { isNum, pyInt, pyRound, toNumber, type Series } from "./stats";
import type { BreakdownItem, Direction, Filters, PlayerRecord, Position, Row, Rule, RuleInfo, SearchResult, View } from "./types";

export const AGE_REFERENCE_DATE = "2026-06-30";

export class SearchError extends Error {}

type Scored = {
  i: number; // index in the position pool
  row: Row;
  score: number;
  traitScore: Record<string, number>;
  pctAll: Record<string, number>;
  pctLeague: Record<string, number>;
  scorePercentile: number;
};

export type SearchOptions = {
  view?: View;
  filters?: Filters;
  limit?: number | null;
  // Compare only within these leagues: players of other leagues are neither scored nor used as
  // the reference (unlike filters.leagues, which only removes players after scoring).
  scope?: string[] | null;
  info?: (row: Row) => PlayerRecord["info"];
};

export function traitSearch(data: PreparedSeason, positionInput: string, rules: Rule[], options: SearchOptions = {}): SearchResult {
  const { view = "all", filters = {}, limit = 30 } = options;
  const position = positionInput.toUpperCase() as Position;
  const resolved = validateRules(position, rules);
  if (!VIEWS.includes(view)) throw new SearchError(`View must be one of ${VIEWS.join(", ")}`);
  let pool = data.players.filter((r) => r.player_position === position);
  if (pool.length === 0) throw new SearchError(`No ${position} players available`);
  const scope = scopeOf(pool, options.scope);
  if (scope.length) {
    const leagues = new Set(scope);
    pool = pool.filter((r) => leagues.has(String(r.competition)));
    if (pool.length === 0) throw new SearchError(`No ${position} players in the chosen leagues`);
  }
  const recompute = scope.length > 0;

  const totalWeight = resolved.reduce((sum, [rule]) => sum + rule.weight, 0);
  const flatTraits: string[] = [];
  const missing = pool.map(() => false);
  const reasons = new Map<string, number>();
  const competitions = keys(pool, "competition");
  const score: Series = pool.map(() => 0);
  const traitScore: Record<string, Series> = {};
  const pctAll: Record<string, Series> = {};
  const pctLeague: Record<string, Series> = {};
  for (const [rule, direction] of resolved) {
    const key = rule.trait;
    const chosen = traitLevels(pool, key, view, recompute);
    const other = traitLevels(pool, key, view === "all" ? "own" : "all", recompute);
    const [allLevels, ownLevels] = view === "all" ? [chosen, other] : [other, chosen];
    if (chosen.flat) flatTraits.push(key);
    const s = scoreFromLevel(chosen.level, direction);
    traitScore[key] = s;
    pctAll[key] = percentile(scoreFromLevel(allLevels.level, direction));
    pctLeague[key] = percentile(scoreFromLevel(ownLevels.level, direction), competitions);
    pool.forEach((row, i) => {
      if (!isNum(s[i]) && !missing[i]) {
        const reason = missingReason(row, key, data.physicalUnavailable);
        reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
      }
    });
    s.forEach((v, i) => {
      if (!isNum(v)) missing[i] = true;
      score[i] += ((isNum(v) ? v : 0) * rule.weight) / totalWeight;
    });
  }

  const kept = pool.map((_, i) => i).filter((i) => !missing[i]);
  const keptPercentile = percentile(kept.map((i) => score[i]));
  let ranked: Scored[] = kept.map((i, k) => ({
    i,
    row: pool[i],
    score: score[i],
    traitScore: Object.fromEntries(Object.keys(traitScore).map((key) => [key, traitScore[key][i]])),
    pctAll: Object.fromEntries(Object.keys(pctAll).map((key) => [key, pctAll[key][i]])),
    pctLeague: Object.fromEntries(Object.keys(pctLeague).map((key) => [key, pctLeague[key][i]])),
    scorePercentile: keptPercentile[k],
  }));
  const [filtered, filterRemoved] = applyFilters(ranked, filters);
  ranked = filtered;
  for (const [reason, n] of filterRemoved) reasons.set(reason, (reasons.get(reason) ?? 0) + n);

  // Ties: the raw value of the heaviest trait, then minutes, then player id. NaN sorts last.
  const [topRule, topDirection] = resolved.reduce((best, item) => (item[0].weight > best[0].weight ? item : best));
  const tie = (s: Scored) => {
    const v = toNumber(s.row[`raw_${topRule.trait}`]);
    return topDirection === "higher" ? v : -v;
  };
  const sortKeys: [(s: Scored) => number, boolean][] = [
    [(s) => s.score, false],
    [tie, false],
    [(s) => toNumber(s.row.minutesPlayed), false],
    [(s) => toNumber(s.row.player_id), true],
  ];
  ranked = ranked
    .map((s, order) => ({ s, order }))
    .sort((a, b) => {
      for (const [get, ascending] of sortKeys) {
        const x = get(a.s);
        const y = get(b.s);
        const xNaN = !isNum(x);
        const yNaN = !isNum(y);
        if (xNaN || yNaN) {
          if (xNaN && yNaN) continue;
          return xNaN ? 1 : -1;
        }
        if (x !== y) return ascending ? x - y : y - x;
      }
      return a.order - b.order;
    })
    .map(({ s }) => s);
  if (limit !== null) ranked = ranked.slice(0, limit);

  const base = context(data, position, view, pool, scope);
  const chosenKeys = new Set(resolved.map(([rule]) => rule.trait));
  const ctx: SearchContext = {
    ...base,
    risks: new Map([...base.risks].filter(([key]) => !chosenKeys.has(key))),
  };
  const players = ranked.map((s, k) => playerRecord(s, k + 1, resolved, totalWeight, ctx, options.info));
  const ruleInfo: RuleInfo[] = resolved.map(([rule, direction]) => ({
    trait: rule.trait,
    label: searchable(rule.trait).label,
    direction,
    weight: rule.weight,
    share: pyRound((100 * rule.weight) / totalWeight, 1),
  }));
  const notes = searchNotes(position, resolved.map(([rule]) => rule), flatTraits, view);
  return { players, removed: Object.fromEntries(reasons), notes, rules: ruleInfo, poolSize: pool.length };
}

// The leagues a scoped search compares within, sorted; [] when it covers every league of the pool.
export function scopeOf(pool: Row[], scope: string[] | null | undefined): string[] {
  if (!scope || scope.length === 0) return [];
  const chosen = [...new Set(scope)].sort();
  const covered = pool.every((r) => chosen.includes(String(r.competition)));
  return covered ? [] : chosen;
}

// The percentiles that depend only on position, view and scope (cached between searches).
function context(data: PreparedSeason, position: Position, view: View, pool: Row[], scope: string[]): SearchContext {
  const key = `${position}:${view}:${scope.join(",")}`;
  let found = data.contextCache.get(key) as SearchContext | undefined;
  if (!found) {
    found = buildContext(pool, position, view, data.links[position] ?? {}, scope.length > 0);
    if (data.contextCache.size > 200) data.contextCache.clear();
    data.contextCache.set(key, found);
  }
  return found;
}

// Return (rule, direction) pairs; direction is "higher" (more is wanted) or "lower".
export function validateRules(position: Position, rules: Rule[]): [Rule, Direction][] {
  if (!POSITIONS.includes(position)) throw new SearchError("Position must be G, D, M or F");
  if (rules.length === 0) throw new SearchError("Choose at least one trait");
  const traitKeys = rules.map((r) => r.trait);
  if (new Set(traitKeys).size !== traitKeys.length) throw new SearchError("Each trait can be chosen once");
  return rules.map((rule) => {
    const trait = SEARCHABLE_BY_KEY.get(rule.trait);
    if (!trait) throw new SearchError(`${rule.trait} is not a searchable trait`);
    if (!trait.positions.includes(position)) throw new SearchError(`${trait.label} does not apply to ${POSITION_NAMES[position]}`);
    if (!Number.isInteger(rule.weight) || rule.weight < 1 || rule.weight > 5) {
      throw new SearchError(`Weight for ${trait.label} must be a whole number from 1 to 5`);
    }
    let direction: Direction;
    if (isStyle(trait)) {
      if (rule.end !== "high" && rule.end !== "low") throw new SearchError(`${trait.label} is a style trait: choose the high or low end`);
      direction = rule.end === "high" ? "higher" : "lower";
    } else {
      if (rule.end) {
        const expected = trait.direction === "higher" ? "high" : "low";
        if (rule.end !== expected) throw new SearchError(`${trait.label} has a fixed direction (${trait.direction} is better)`);
      }
      direction = trait.direction as Direction;
    }
    return [rule, direction];
  });
}

export function missingReason(row: Row, key: string, physicalUnavailable: Set<string>): string {
  const trait = searchable(key);
  if (PHYSICAL_TRAITS.includes(key) && physicalUnavailable.has(String(row.competition))) {
    return `${trait.label}: physical data unavailable in ${row.competition}`;
  }
  if (isRatio(trait)) {
    const attempts = toNumber(row[trait.sample]);
    if (isNum(attempts) && attempts === 0) return `${trait.label}: no ${SAMPLE_WORDS[trait.sample] ?? trait.sample}`;
  }
  return `${trait.label}: no data`;
}

// Age in years on the reference date: whole days / 365.25 (as pandas computes it).
export function ageOn(dateOfBirth: string | number | null, reference: string): number {
  if (typeof dateOfBirth !== "string") return NaN;
  const birth = Date.parse(`${dateOfBirth.slice(0, 10)}T00:00:00Z`);
  const ref = Date.parse(`${reference}T00:00:00Z`);
  if (Number.isNaN(birth) || Number.isNaN(ref)) return NaN;
  return Math.floor((ref - birth) / 86_400_000) / 365.25;
}

const METADATA_FILTERS: (keyof Filters)[] = ["minAge", "maxAge", "maxValue", "foot", "minHeight"];

// Filters run after scoring, so scores and percentiles don't depend on them.
export function applyFilters<T extends { row: Row }>(input: T[], filters: Filters): [T[], Map<string, number>] {
  const removed = new Map<string, number>();
  let ranked = input;
  const keep = (mask: (row: Row) => boolean, reason: string) => {
    const next = ranked.filter((s) => mask(s.row));
    if (next.length < ranked.length) removed.set(reason, (removed.get(reason) ?? 0) + ranked.length - next.length);
    ranked = next;
  };
  const set = (v: unknown) => v !== null && v !== undefined && v !== "";
  const known = (v: unknown) => (typeof v === "number" ? isNum(v) : v !== null && v !== undefined);

  if (METADATA_FILTERS.some((name) => set(filters[name]))) {
    keep((r) => known(r.player_date_of_birth) || known(r.player_market_value) || known(r.player_preferred_foot) || known(r.player_height_cm),
      "filter: personal information unknown");
  }
  if (filters.leagues && filters.leagues.length) {
    const leagues = new Set(filters.leagues);
    keep((r) => leagues.has(String(r.competition)), "filter: league");
  }
  if (set(filters.minMinutes)) keep((r) => toNumber(r.minutesPlayed) >= filters.minMinutes!, "filter: minutes");
  if (set(filters.minAge) || set(filters.maxAge)) {
    const reference = filters.ageReferenceDate ?? AGE_REFERENCE_DATE;
    keep((r) => {
      const age = ageOn(r.player_date_of_birth, reference);
      if (!isNum(age)) return false;
      if (set(filters.minAge) && !(age >= filters.minAge!)) return false;
      if (set(filters.maxAge) && !(age <= filters.maxAge!)) return false;
      return true;
    }, "filter: age");
  }
  if (set(filters.maxValue)) keep((r) => toNumber(r.player_market_value) <= filters.maxValue!, "filter: market value");
  if (filters.foot) {
    const wanted = filters.foot.toLowerCase();
    keep((r) => {
      const foot = typeof r.player_preferred_foot === "string" ? r.player_preferred_foot.toLowerCase() : null;
      return foot !== null && (foot === wanted || foot === "both");
    }, "filter: preferred foot");
  }
  if (set(filters.minHeight)) keep((r) => toNumber(r.player_height_cm) >= filters.minHeight!, "filter: height");
  if (set(filters.excludeTeamId)) keep((r) => String(r.team_id) !== String(filters.excludeTeamId), "filter: excluded team");
  return [ranked, removed];
}

export function buildContext(pool: Row[], position: Position, view: View, links: Record<string, Record<string, number>>, recompute = false): SearchContext {
  const groups = view === "own" ? keys(pool, "competition") : undefined;
  const risks = new Map<string, Series>();
  const extra = new Map<string, Series>();
  const others = new Map<string, [Series, Series]>();
  const riskKeys = hiddenRisksFor(position);
  const has = (name: string) => pool.length > 0 && name in pool[0];
  for (const key of riskKeys) {
    if (has(`raw_${key}`) && has(`trait_level_${key}`)) risks.set(key, percentile(traitLevels(pool, key, view, recompute).level));
  }
  for (const risk of EXTRA_RISKS) {
    const name = `extra_${risk.key}`;
    if (risk.positions.includes(position) && has(name)) {
      const values = column(pool, name);
      extra.set(risk.key, percentile(risk.badWhen === "high" ? values : values.map((v) => -v)));
    }
  }
  for (const trait of traitsForPosition(position)) {
    if (isStyle(trait) || riskKeys.includes(trait.key) || !has(`raw_${trait.key}`) || !has(`trait_level_${trait.key}`)) continue;
    const s = scoreFromLevel(traitLevels(pool, trait.key, view, recompute).level, trait.direction as Direction);
    others.set(trait.key, [percentile(s, groups), percentileAtOrBelow(s, groups)]);
  }
  return { position, view, risks, extra, others, links };
}

function playerRecord(s: Scored, rank: number, resolved: [Rule, Direction][], totalWeight: number, ctx: SearchContext,
  info?: (row: Row) => PlayerRecord["info"]): PlayerRecord {
  const row = s.row;
  const breakdown: BreakdownItem[] = resolved.map(([rule, direction]) => {
    const trait = searchable(rule.trait);
    const raw = toNumber(row[`raw_${rule.trait}`]);
    const share = rule.weight / totalWeight;
    const score = s.traitScore[rule.trait];
    const attempts = isRatio(trait) ? toNumber(row[trait.sample]) : NaN;
    return {
      trait: rule.trait,
      label: trait.label,
      direction,
      value: raw,
      value_text: formatValue(trait, raw),
      score: pyRound(score, 1),
      share: pyRound(100 * share, 1),
      points: pyRound(share * score, 1),
      pct_all: pyRound(s.pctAll[rule.trait], 1),
      pct_league: pyRound(s.pctLeague[rule.trait], 1),
      attempts: isRatio(trait) && isNum(attempts) ? pyInt(attempts) : null,
    };
  });
  const insights = playerInsights(row, s.i, breakdown, resolved, ctx);
  return {
    rank,
    player_id: toNumber(row.player_id),
    player_name: String(row.player_name),
    team_name: String(row.team_name),
    team_id: String(row.team_id),
    competition: String(row.competition),
    minutes: pyInt(toNumber(row.minutesPlayed)),
    score: pyRound(s.score, 1),
    score_percentile: pyRound(s.scorePercentile, 1),
    breakdown,
    ...insights,
    info: info ? info(row) : emptyInfo(row),
  };
}

function emptyInfo(row: Row): PlayerRecord["info"] {
  return { competition_name: String(row.competition_name ?? row.competition), team_logo: null, age: null, foot: null, height_cm: null, market_value: null, country: null };
}
