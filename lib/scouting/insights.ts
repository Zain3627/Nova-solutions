// Deterministic text for each ranked player and once-per-search notes (port of search/insights.py).
// Per player: strengths, weak points, hidden risks, warnings, team style card and team notes.

import {
  ALL_BY_KEY, ELITE, EXTRA_RISKS, HIDDEN_RISK_PERCENTILE, LINK_RHO, LOW_MINUTES, LOW_SAMPLE_ATTEMPTS,
  OTHER_ELITE, OTHER_VERY_WEAK, OUTPERFORM_GAP, POSITION_NAMES, SAMPLE_WORDS, STRONG, TEAM_EXTREME,
  TEAM_STYLES, WEAK, WEAKEST_GAP, formatValue, isRatio, isStyle, searchable, type ExtraRisk,
} from "./catalogue";
import { fmt, isNum, pyInt, pyRound, toNumber, type Series } from "./stats";
import type { BreakdownItem, Direction, Position, Row, Rule, View } from "./types";

// Per-search, per-position data shared by every player's insights. Series are indexed by pool position.
export type SearchContext = {
  position: Position;
  view: View;
  risks: Map<string, Series>; // existing risk -> "worse than %"
  extra: Map<string, Series>; // extra risk -> "worse than %"
  others: Map<string, [Series, Series]>; // unchosen directional trait -> (share below, share at or below)
  links: Record<string, Record<string, number>>; // trait -> style -> rho
};

type PctKey = "pct_all" | "pct_league";

const group = (position: Position, view: View) => POSITION_NAMES[position] + (view === "own" ? " in his league" : "");

function comparison(traitKey: string, direction: Direction): string {
  if (isStyle(searchable(traitKey))) return direction === "higher" ? "higher than" : "lower than";
  return "better than";
}

const num = (row: Row, name: string) => toNumber(row[name]);

function count(row: Row, name: string): number {
  const value = num(row, name);
  return isNum(value) ? (value * num(row, "minutesPlayed")) / 90 : NaN;
}

const raw = (row: Row, key: string) => num(row, `raw_${key}`);

export function playerInsights(row: Row, index: number, breakdown: BreakdownItem[], resolved: [Rule, Direction][], context: SearchContext) {
  const { position, view } = context;
  const g = group(position, view);
  const pctKey: PctKey = view === "own" ? "pct_league" : "pct_all";
  const chosen = new Set(resolved.map(([rule]) => rule.trait));

  const [strengths, weakPoints] = chosenTraits(breakdown, pctKey, g);
  const [otherStrengths, otherWeak] = otherTraits(row, index, context, chosen, g);
  strengths.push(...otherStrengths);
  weakPoints.push(...otherWeak);
  const outputWarnings: string[] = [];
  if (position !== "G") expectedOutput(row, strengths, weakPoints, outputWarnings);

  const teamStyle: Record<string, number | null> = {};
  for (const style of TEAM_STYLES) {
    const value = num(row, `team_style_${style.key}`);
    teamStyle[style.label] = isNum(value) ? pyInt(pyRound(value)) : null;
  }
  return {
    strengths,
    weak_points: weakPoints,
    hidden_risks: hiddenRisks(row, index, context, g),
    warnings: [...warnings(row, index, breakdown, chosen, context), ...outputWarnings],
    team_style: teamStyle,
    team_notes: teamNotes(row, breakdown, pctKey, context),
  };
}

function chosenTraits(breakdown: BreakdownItem[], pctKey: PctKey, g: string): [string[], string[]] {
  const line = (prefix: string, item: BreakdownItem, only = false) =>
    `${prefix} – ${item.label}: ${item.value_text}, ${only ? "only " : ""}` +
    `${comparison(item.trait, item.direction)} ${pyInt(item[pctKey])}% of ${g}.`;

  const ordered = stableSortDesc(breakdown, (item) => item[pctKey]);
  const strengths = ordered.filter((item) => item[pctKey] >= STRONG).map((item) => line(item[pctKey] >= ELITE ? "Elite" : "Strong", item));
  const below = [...ordered].reverse().filter((item) => item[pctKey] < WEAK);
  const weakPoints = below.map((item) => line("Below average", item, true));
  if (ordered.length >= 2) {
    const lowest = ordered[ordered.length - 1];
    const best = ordered[0];
    if (!below.includes(lowest) && best[pctKey] - lowest[pctKey] >= WEAKEST_GAP) {
      weakPoints.push(line("Weakest of your chosen traits", lowest));
    }
  }
  return [strengths, weakPoints];
}

// Python's sorted(..., reverse=True) is stable and keeps equal items in their original order.
function stableSortDesc<T>(items: T[], key: (item: T) => number): T[] {
  return items.map((item, i) => [item, i] as const).sort((a, b) => key(b[0]) - key(a[0]) || a[1] - b[1]).map(([item]) => item);
}

function stableSortAsc<T>(items: T[], key: (item: T) => number): T[] {
  return items.map((item, i) => [item, i] as const).sort((a, b) => key(a[0]) - key(b[0]) || a[1] - b[1]).map(([item]) => item);
}

function otherTraits(row: Row, index: number, context: SearchContext, chosen: Set<string>, g: string): [string[], string[]] {
  const strong: [number, string][] = [];
  const weak: [number, string][] = [];
  for (const [key, [below, atOrBelow]] of context.others) {
    if (chosen.has(key)) continue;
    const value = below[index];
    const tied = atOrBelow[index];
    if (!isNum(value)) continue;
    const trait = searchable(key);
    const text = `${trait.label}: ${formatValue(trait, raw(row, key))}`;
    if (value >= OTHER_ELITE) {
      strong.push([value, `Elite (not in your search) – ${text}, better than ${pyInt(value)}% of ${g}.`]);
    } else if (tied <= OTHER_VERY_WEAK) {
      weak.push([value, `Very weak (not in your search) – ${text}, better than only ${pyInt(value)}% of ${g}.`]);
    }
  }
  return [stableSortDesc(strong, (x) => x[0]).map(([, t]) => t), stableSortAsc(weak, (x) => x[0]).map(([, t]) => t)];
}

// Goals vs xG and assists vs xA over the season (outfield players, always shown).
function expectedOutput(row: Row, strengths: string[], weakPoints: string[], warns: string[]) {
  const goals = count(row, "raw_goals_per90");
  const xg = count(row, "raw_expected_goals_per90");
  if (isNum(goals) && isNum(xg)) {
    const gap = goals - xg;
    if (gap >= OUTPERFORM_GAP) {
      strengths.push(`Scores more than his chances suggest: ${fmt(goals, 0)} goals from ${fmt(xg, 1)} xG (+${fmt(gap, 1)}).`);
    } else if (gap <= -OUTPERFORM_GAP) {
      weakPoints.push(`Scores fewer than his chances suggest: ${fmt(goals, 0)} goals from ${fmt(xg, 1)} xG (${fmt(gap, 1)}).`);
    }
  }
  const assists = count(row, "raw_assists_per90");
  const xa = count(row, "raw_expected_assists_per90");
  if (isNum(assists) && isNum(xa)) {
    if (xa - assists >= OUTPERFORM_GAP) {
      strengths.push(`Creates good chances that teammates didn't finish: ${fmt(assists, 0)} assists from ${fmt(xa, 1)} xA.`);
    } else if (assists - xa >= OUTPERFORM_GAP) {
      warns.push(`Assists flattered by teammates' finishing: ${fmt(assists, 0)} assists from ${fmt(xa, 1)} xA.`);
    }
  }
}

function extraText(row: Row, risk: ExtraRisk, worse: number, g: string): string {
  const value = num(row, `extra_${risk.key}`);
  const minutes = num(row, "minutesPlayed");
  if (risk.kind === "count") return `${risk.label}: ${fmt((value * minutes) / 90, 0)} this season, more than ${pyInt(worse)}% of ${g}.`;
  if (risk.kind === "per90") return `${risk.label}: ${fmt(value, 2)} per 90, more than ${pyInt(worse)}% of ${g}.`;
  if (risk.kind === "share") return `Played only ${fmt(100 * value, 0)}% of his team's minutes, fewer than ${pyInt(worse)}% of ${g}.`;
  return `Started only ${pyInt(num(row, "matchesStarted"))} of ${pyInt(num(row, "appearances"))} appearances, fewer than ${pyInt(worse)}% of ${g}.`;
}

function flaggedExtra(row: Row, index: number, context: SearchContext, section: ExtraRisk["section"]): [number, string][] {
  const found: [number, string][] = [];
  for (const risk of EXTRA_RISKS) {
    const series = context.extra.get(risk.key);
    if (risk.section !== section || !series) continue;
    const worse = series[index];
    if (isNum(worse) && worse >= HIDDEN_RISK_PERCENTILE) {
      found.push([worse, extraText(row, risk, worse, POSITION_NAMES[context.position])]);
    }
  }
  return found;
}

function hiddenRisks(row: Row, index: number, context: SearchContext, g: string): string[] {
  const found: [number, string][] = [];
  for (const [key, pct] of context.risks) {
    const worse = pct[index];
    if (isNum(worse) && worse >= HIDDEN_RISK_PERCENTILE) {
      const trait = ALL_BY_KEY.get(key)!;
      found.push([worse, `${trait.label}: ${formatValue(trait, raw(row, key))}, more than ${pyInt(worse)}% of ${g}.`]);
    }
  }
  found.push(...flaggedExtra(row, index, context, "hidden_risks"));
  return stableSortDesc(found, (x) => x[0]).map(([, t]) => t);
}

function warnings(row: Row, index: number, breakdown: BreakdownItem[], chosen: Set<string>, context: SearchContext): string[] {
  const out: string[] = [];
  const minutes = num(row, "minutesPlayed");
  if (minutes < LOW_MINUTES) out.push(`Only ${pyInt(minutes)} minutes played: a small sample.`);
  out.push(...flaggedExtra(row, index, context, "warnings").map(([, t]) => t));
  for (const item of breakdown) {
    const trait = searchable(item.trait);
    if (isRatio(trait) && item.attempts !== null && item.attempts < LOW_SAMPLE_ATTEMPTS) {
      const word = SAMPLE_WORDS[trait.sample] ?? trait.sample;
      out.push(`${trait.label} is based on only ${item.attempts} ${word}: this percentage is unreliable.`);
    }
  }
  if (chosen.has("dribbled_past_per90")) {
    const item = breakdown.find((b) => b.trait === "dribbled_past_per90")!;
    const tacklesLevel = num(row, "trait_level_tackles_per90");
    if (item.score >= 70 && isNum(tacklesLevel) && tacklesLevel < 30) {
      out.push(`Rarely dribbled past, but also rarely tackles (${fmt(raw(row, "tackles_per90"), 2)} tackles per 90).`);
    }
  }
  return out;
}

// "May be boosted" / "achieved even though" notes from learned trait–team style links (one line each).
function teamNotes(row: Row, breakdown: BreakdownItem[], pctKey: PctKey, context: SearchContext): string[] {
  const notes: string[] = [];
  for (const item of breakdown) {
    if (item[pctKey] < STRONG) continue;
    const boosted: string[] = [];
    const despite: string[] = [];
    for (const style of TEAM_STYLES) {
      const rho = context.links[item.trait]?.[style.key];
      const teamPct = num(row, `team_style_${style.key}`);
      if (rho === undefined || Math.abs(rho) < LINK_RHO || !isNum(teamPct)) continue;
      let teamSide: number;
      let phrase: string;
      if (teamPct >= 100 - TEAM_EXTREME) [teamSide, phrase] = [1, style.high];
      else if (teamPct <= TEAM_EXTREME) [teamSide, phrase] = [-1, style.low];
      else continue;
      const effect = (rho > 0 ? 1 : -1) * teamSide * (item.direction === "higher" ? 1 : -1);
      (effect > 0 ? boosted : despite).push(`${phrase} (${style.label.toLowerCase()} ${fmt(teamPct, 0)}/100)`);
    }
    if (boosted.length) notes.push(`${item.label} may be boosted: ${row.team_name} ${boosted.join(", ")} in ${row.competition}.`);
    if (despite.length) notes.push(`${item.label} achieved even though ${row.team_name} ${despite.join(", ")} in ${row.competition}: may be underrated.`);
  }
  return notes;
}

export function searchNotes(position: Position, rules: Rule[], flatTraits: string[], view: View): string[] {
  const notes: string[] = [];
  if (flatTraits.length) {
    const labels = flatTraits.map((key) => searchable(key).label).join(", ");
    notes.push(`Rare event for ${POSITION_NAMES[position]}: ${labels}. Most players have none, so these traits are scored by rank of the actual count (small numbers).`);
  }
  for (const rule of rules) {
    const trait = searchable(rule.trait);
    if (trait.warning) notes.push(`${trait.label}: ${trait.warning}`);
  }
  if (view === "own" && position === "G") notes.push("Own-league view for goalkeepers compares only 23–33 keepers per league.");
  notes.push("Limitations: season totals only, with no event locations or match context.");
  if (view === "all") notes.push("All-league view: levels are not adjusted for league strength.");
  if (position === "G") notes.push("Save rates do not account for how difficult the shots were (no goals-prevented data).");
  return notes;
}
