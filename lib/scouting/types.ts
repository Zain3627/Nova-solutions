// Shared types of the scouting engine (port of statistics_module/search).

export type Position = "G" | "D" | "M" | "F";
export type View = "all" | "own";
export type Direction = "higher" | "lower";

export type TraitDefinition = {
  key: string;
  label: string;
  category: string;
  positions: Position[];
  unit: string;
  direction: "higher" | "lower" | "neutral";
  sample: string; // the attempt-count column ("minutesPlayed" for per-90 traits)
  searchable: boolean;
  warning: string;
};

// One player-season row with the column names the Python engine uses
// (player_position, minutesPlayed, raw_*, trait_level_*, totalPasses, ...).
// Numbers are NaN when not measured; text is null when unknown.
export type Row = Record<string, number | string | null>;

export type Rule = {
  trait: string;
  weight: number; // 1..5
  end?: "high" | "low" | null; // required for style traits only
};

export type Filters = {
  leagues?: string[] | null;
  minAge?: number | null;
  maxAge?: number | null;
  maxValue?: number | null;
  foot?: string | null;
  minMinutes?: number | null;
  minHeight?: number | null;
  excludeTeamId?: number | null;
  ageReferenceDate?: string;
};

export type BreakdownItem = {
  trait: string;
  label: string;
  direction: Direction;
  value: number;
  value_text: string;
  score: number;
  share: number;
  points: number;
  pct_all: number;
  pct_league: number;
  attempts: number | null;
};

// Player facts shown on cards (not part of the Python record).
export type PlayerInfo = {
  competition_name: string;
  team_logo: string | null;
  age: number | null;
  foot: string | null;
  height_cm: number | null;
  market_value: number | null;
  country: string | null;
};

export type PlayerRecord = {
  rank: number;
  player_id: number;
  player_name: string;
  team_name: string;
  team_id: string;
  competition: string;
  minutes: number;
  score: number;
  score_percentile: number;
  breakdown: BreakdownItem[];
  strengths: string[];
  weak_points: string[];
  hidden_risks: string[];
  warnings: string[];
  team_style: Record<string, number | null>;
  team_notes: string[];
  info: PlayerInfo;
};

export type RuleInfo = {
  trait: string;
  label: string;
  direction: Direction;
  weight: number;
  share: number;
};

export type SearchResult = {
  players: PlayerRecord[];
  removed: Record<string, number>; // reason -> number of players removed
  notes: string[];
  rules: RuleInfo[];
  poolSize: number; // players of the position before scoring
};

export type SimilarPlayer = {
  rank: number;
  player_id: number;
  player_name: string;
  team_name: string;
  team_logo: string | null;
  competition: string;
  competition_name: string;
  foot: string | null;
  age: number | null;
  market_value: number | null;
  minutes: number;
  score: number;
  cos_player: number;
  cos_team: number;
  cos_league: number;
};
