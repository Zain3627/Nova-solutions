// The search lives in the URL so a result page can be shared, bookmarked and reached with Back:
// ?pos=D&rules=tackles_per90:3,passes_per90:2:high&view=all&leagues=premier_league&maxAge=27&foot=Left

import type { Filters, Position, Rule, View } from "./types";

export type SearchQuery = {
  season: number | null;
  position: Position | null;
  rules: Rule[];
  view: View;
  filters: Omit<Filters, "excludeTeamId" | "ageReferenceDate">;
  excludeOwnClub: boolean;
};

export const EMPTY_QUERY: SearchQuery = {
  season: null,
  position: null,
  rules: [],
  view: "all",
  filters: {},
  excludeOwnClub: true,
};

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function get(params: Params, name: string): string | null {
  if (params instanceof URLSearchParams) return params.get(name);
  const value = params[name];
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function number(params: Params, name: string): number | null {
  const text = get(params, name);
  if (text === null || text.trim() === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function parseQuery(params: Params): SearchQuery {
  const pos = get(params, "pos")?.toUpperCase();
  const rules: Rule[] = (get(params, "rules") ?? "")
    .split(",")
    .filter(Boolean)
    .map((part) => {
      const [trait, weight, end] = part.split(":");
      return { trait, weight: Number(weight), end: end === "high" || end === "low" ? end : null };
    });
  const foot = get(params, "foot");
  return {
    season: number(params, "season"),
    position: pos === "G" || pos === "D" || pos === "M" || pos === "F" ? pos : null,
    rules,
    view: get(params, "view") === "own" ? "own" : "all",
    filters: {
      leagues: (get(params, "leagues") ?? "").split(",").filter(Boolean),
      minAge: number(params, "minAge"),
      maxAge: number(params, "maxAge"),
      maxValue: number(params, "maxValue"),
      minHeight: number(params, "minHeight"),
      minMinutes: number(params, "minMinutes"),
      foot: foot === "Left" || foot === "Right" ? foot : null,
    },
    excludeOwnClub: get(params, "own") !== "1",
  };
}

export function queryString(query: SearchQuery): string {
  const params = new URLSearchParams();
  if (query.season !== null) params.set("season", String(query.season));
  if (query.position) params.set("pos", query.position);
  if (query.rules.length) {
    params.set("rules", query.rules.map((r) => [r.trait, r.weight, r.end].filter(Boolean).join(":")).join(","));
  }
  if (query.view === "own") params.set("view", "own");
  const f = query.filters;
  if (f.leagues?.length) params.set("leagues", f.leagues.join(","));
  for (const name of ["minAge", "maxAge", "maxValue", "minHeight", "minMinutes"] as const) {
    if (f[name] !== null && f[name] !== undefined) params.set(name, String(f[name]));
  }
  if (f.foot) params.set("foot", f.foot);
  if (!query.excludeOwnClub) params.set("own", "1");
  return params.toString();
}
