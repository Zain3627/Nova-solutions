// Which traits the search offers and how they are shown (port of search/catalogue.py).
// The trait list itself is generated into catalogue-data.ts.

import { TRAIT_DEFINITIONS } from "./catalogue-data";
import { fmt } from "./stats";
import type { Position, TraitDefinition } from "./types";

export { TRAIT_DEFINITIONS, SAMPLE_SOURCES } from "./catalogue-data";

export const POSITIONS: Position[] = ["G", "D", "M", "F"];
export const POSITION_NAMES: Record<Position, string> = { G: "goalkeepers", D: "defenders", M: "midfielders", F: "forwards" };

export const SEARCHABLE = TRAIT_DEFINITIONS.filter((t) => t.searchable);
export const SEARCHABLE_BY_KEY = new Map(SEARCHABLE.map((t) => [t.key, t]));
export const ALL_BY_KEY = new Map(TRAIT_DEFINITIONS.map((t) => [t.key, t]));

// Coach-facing groups used when listing traits (catalogue category -> group).
export const GROUPS: Record<string, string> = {
  possession: "Passing & ball security", territory: "Passing & ball security",
  security: "Passing & ball security", directness: "Distribution & width",
  distribution: "Distribution & width", width: "Distribution & width",
  creation: "Chance creation", carrying: "Ball carrying",
  shooting: "Shooting & scoring", scoring: "Shooting & scoring", movement: "Shooting & scoring",
  pressing: "Defending & pressing", defending: "Defending & pressing",
  duels: "Duels & aerial", aerial: "Duels & aerial",
  discipline: "Discipline & physical", physical: "Discipline & physical",
  goalkeeping: "Goalkeeping",
};
export const GROUP_ORDER = [
  "Passing & ball security", "Distribution & width", "Chance creation", "Ball carrying",
  "Shooting & scoring", "Defending & pressing", "Duels & aerial", "Discipline & physical", "Goalkeeping",
];

// Traits divided by league coverage: a league below the threshold has no usable values.
export const PHYSICAL_TRAITS = ["distance_covered_per90", "sprints_per90"];
export const PHYSICAL_COVERAGE_THRESHOLD = 0.5;

// Unselected traits checked for "hidden risks" (bad when high); flagged in the worst 15% of the position.
export const HIDDEN_RISKS = {
  outfield: [
    "possession_losses_per90", "possession_losses_per100_touches", "dispossessed_per90",
    "dribbled_past_per90", "defensive_errors_per90", "yellow_cards_per90", "big_chances_missed_per90",
  ],
  G: ["possession_losses_per90", "possession_losses_per100_touches", "crosses_not_claimed_per90"],
};
export const HIDDEN_RISK_PERCENTILE = 85.0;

// Strengths and weak points (percentiles in the active view).
export const ELITE = 90.0;
export const STRONG = 75.0;
export const WEAK = 50.0;
export const WEAKEST_GAP = 30.0;
export const OTHER_ELITE = 90.0;
export const OTHER_VERY_WEAK = 10.0;

// Warnings and outperformance.
export const LOW_MINUTES = 900;
export const LOW_SAMPLE_ATTEMPTS = 20;
export const OUTPERFORM_GAP = 3.0;

// Team style links: |Spearman rho| >= LINK_RHO; a team is extreme in the top/bottom TEAM_EXTREME %.
export const LINK_RHO = 0.3;
export const TEAM_EXTREME = 20.0;

export type ExtraRisk = {
  key: string;
  label: string;
  positions: Position[];
  badWhen: "high" | "low";
  section: "hidden_risks" | "warnings";
  kind: "count" | "per90" | "share" | "starts";
};

export const EXTRA_RISKS: ExtraRisk[] = [
  { key: "errors_to_goal_per90", label: "Errors leading to a goal", positions: POSITIONS, badWhen: "high", section: "hidden_risks", kind: "count" },
  { key: "red_cards_per90", label: "Red cards", positions: POSITIONS, badWhen: "high", section: "hidden_risks", kind: "count" },
  { key: "aerial_lost_per90", label: "Aerial duels lost", positions: ["D", "F"], badWhen: "high", section: "hidden_risks", kind: "per90" },
  { key: "ground_lost_per90", label: "Ground duels lost", positions: ["D", "M", "F"], badWhen: "high", section: "hidden_risks", kind: "per90" },
  { key: "team_minutes_share", label: "Share of team minutes", positions: POSITIONS, badWhen: "low", section: "warnings", kind: "share" },
  { key: "start_share", label: "Starts", positions: ["D", "M", "F"], badWhen: "low", section: "warnings", kind: "starts" },
];

// Each team style is a percentile within the team's own league (0 = lowest, 100 = highest),
// built from the team's season stats per match (search/data.py team_style_table).
export type TeamStyle = { key: string; label: string; high: string; low: string; meaning: string };

export const TEAM_STYLES: TeamStyle[] = [
  { key: "possession", label: "Possession", high: "keeps the ball a lot", low: "has little of the ball", meaning: "passes per match" },
  { key: "direct", label: "Direct play", high: "plays very direct", low: "rarely plays long", meaning: "share of passes that are long balls" },
  { key: "pressing", label: "Pressing", high: "presses high", low: "rarely presses high", meaning: "balls won in the attacking third per match" },
  { key: "attack", label: "Attack volume", high: "takes many shots", low: "takes few shots", meaning: "shots per match" },
  { key: "goal_difference", label: "Goal difference", high: "dominates its league", low: "struggles in its league", meaning: "goals scored minus conceded per match" },
  { key: "shots_faced", label: "Shots faced", high: "faces many shots", low: "faces few shots", meaning: "shots on target faced per match" },
];

// Words for the attempt counts behind ratio traits ("based on 4 crosses").
export const SAMPLE_WORDS: Record<string, string> = {
  totalPasses: "passes", touches: "touches", totalLongBalls: "long balls",
  totalChippedPasses: "chipped passes", totalCross: "crosses", totalContest: "dribble attempts",
  totalShots: "shots", tackles: "tackles", _total_duels: "duels", _ground_duels: "ground duels",
  _aerial_duels: "aerial duels", _shots_faced: "shots on target faced",
  _inside_box_shots_faced: "inside-box shots faced", _outside_box_shots_faced: "outside-box shots faced",
  _claim_events: "claim events", _claim_or_punch: "claims or punches",
  _caught_or_parried: "caught or parried saves", runsOut: "runs out", penaltyFaced: "penalties faced",
};

const UNIT_SUFFIX: Record<string, string> = {
  per90: " per 90", per100: " per 100 touches", km_per90: " km per 90", kmh: " km/h",
  ratio: "", share: "", fraction: "",
};

export const isStyle = (trait: TraitDefinition) => trait.direction === "neutral";

// Ratio traits have their own attempt count (shown, and used for low-sample warnings).
export const isRatio = (trait: TraitDefinition) => trait.sample !== "minutesPlayed";

export const traitsForPosition = (position: Position) => SEARCHABLE.filter((t) => t.positions.includes(position));

export const hiddenRisksFor = (position: Position) => (position === "G" ? HIDDEN_RISKS.G : HIDDEN_RISKS.outfield);

export function searchable(key: string): TraitDefinition {
  const trait = SEARCHABLE_BY_KEY.get(key);
  if (!trait) throw new Error(`${key} is not a searchable trait`);
  return trait;
}

export function traitDefinition(key: string): TraitDefinition {
  const trait = ALL_BY_KEY.get(key);
  if (!trait) throw new Error(`Unknown trait ${key}`);
  return trait;
}

// Human-readable raw value with its unit.
export function formatValue(trait: TraitDefinition, value: number): string {
  if (Number.isNaN(value)) return "n/a";
  const label = trait.label.toLowerCase();
  if (label.endsWith("per 90") || label.endsWith("per 100 touches")) {
    return trait.unit === "per100" ? fmt(value, 1) : fmt(value, 2);
  }
  if (trait.unit === "share" || trait.unit === "fraction") return `${fmt(100 * value, 1)}%`;
  if (trait.unit === "ratio") return fmt(value, 3);
  if (trait.unit === "per100") return `${fmt(value, 1)}${UNIT_SUFFIX.per100}`;
  return `${fmt(value, 2)}${UNIT_SUFFIX[trait.unit] ?? ""}`;
}
