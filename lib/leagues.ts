export type LeagueValue =
  | "premier_league"
  | "la_liga"
  | "bundesliga"
  | "serie_a"
  | "ligue_1"
  | "egyptian_premier_league"
  | "algerian_ligue_1"
  | "botola_pro"
  | "saudi_pro_league"
  | "turkish_super_lig"
  | "uefa_champions_league"
  | "uefa_europa_league"
  | "uefa_conference_league"
  | "caf_champions_league"
  | "caf_confederation_cup";

export const LEAGUES: {
  value: LeagueValue;
  label: string;
  icon: string;
}[] = [
  {
    value: "premier_league",
    label: "Premier League",
    icon: "/league-icons/england_english-premier-league.football-logos.cc.svg",
  },
  {
    value: "la_liga",
    label: "La Liga",
    icon: "/league-icons/spain_la-liga.football-logos.cc.svg",
  },
  {
    value: "bundesliga",
    label: "Bundesliga",
    icon: "/league-icons/germany_bundesliga.football-logos.cc.svg",
  },
  {
    value: "serie_a",
    label: "Serie A",
    icon: "/league-icons/italy_serie-a.football-logos.cc.svg",
  },
  {
    value: "ligue_1",
    label: "Ligue 1",
    icon: "/league-icons/france_ligue-1.football-logos.cc.svg",
  },
  {
    value: "egyptian_premier_league",
    label: "Egyptian Premier League",
    icon: "/league-icons/egypt_egyptian-premier-league.football-logos.cc.svg",
  },
  {
    value: "algerian_ligue_1",
    label: "Algerian Ligue 1",
    icon: "/league-icons/algeria_ligue-1.football-logos.cc.svg",
  },
  {
    value: "botola_pro",
    label: "Botola Pro",
    icon: "/league-icons/morocco_botola-pro.football-logos.cc.svg",
  },
  {
    value: "saudi_pro_league",
    label: "Saudi Pro League",
    icon: "/league-icons/saudi-arabia_saudi-professional-league.football-logos.cc.svg",
  },
  {
    value: "turkish_super_lig",
    label: "Turkish Süper Lig",
    icon: "/league-icons/turkey_super-lig.football-logos.cc.svg",
  },
  {
    value: "uefa_champions_league",
    label: "UEFA Champions League",
    icon: "/league-icons/tournaments_uefa-champions-league.football-logos.cc.svg",
  },
  {
    value: "uefa_europa_league",
    label: "UEFA Europa League",
    icon: "/league-icons/tournaments_uefa-europa-league.football-logos.cc.svg",
  },
  {
    value: "uefa_conference_league",
    label: "UEFA Conference League",
    icon: "/league-icons/tournaments_uefa-conference-league.football-logos.cc.svg",
  },
  {
    value: "caf_champions_league",
    label: "CAF Champions League",
    icon: "/league-icons/tournaments_caf-champions-league.football-logos.cc.svg",
  },
  {
    value: "caf_confederation_cup",
    label: "CAF Confederation Cup",
    icon: "/league-icons/toppng.com-caf-confederation-cup-logo-vector-512x512.svg",
  },
];

export const LEAGUE_VALUES = LEAGUES.map((l) => l.value);

// Domestic competitions currently available to coach accounts. International
// competitions remain available in the fan statistics area.
export const COACH_LEAGUES = LEAGUES.filter((league) =>
  [
    "premier_league",
    "la_liga",
    "bundesliga",
    "serie_a",
    "ligue_1",
    "turkish_super_lig",
    "saudi_pro_league",
    "egyptian_premier_league",
    "botola_pro",
    "algerian_ligue_1",
  ].includes(league.value)
);

export const COACH_LEAGUE_VALUES = COACH_LEAGUES.map(
  (league) => league.value
);

export type SeasonValue = "23_24" | "24_25" | "25_26" | "26_27";

export const SEASONS: { value: SeasonValue; label: string }[] = [
  { value: "23_24", label: "2023/24" },
  { value: "24_25", label: "2024/25" },
  { value: "25_26", label: "2025/26" },
  { value: "26_27", label: "2026/27" },
];

export const SEASON_VALUES = SEASONS.map((s) => s.value);

export function isLeagueValue(value: string): value is LeagueValue {
  return (LEAGUE_VALUES as string[]).includes(value);
}

export function isSeasonValue(value: string): value is SeasonValue {
  return (SEASON_VALUES as string[]).includes(value);
}

// "25_26" -> 2025, competition_seasons.start_year.
export function seasonStartYear(season: SeasonValue): number {
  return 2000 + Number(season.slice(0, 2));
}

// The newest season the site offers (the one being played now).
export const CURRENT_SEASON: SeasonValue = SEASON_VALUES[SEASON_VALUES.length - 1];
