// Checks that the TypeScript scouting engine gives the same answers as the Python one.
//
//   1. statistics-module: .venv/bin/python scripts/export_search_fixtures.py
//   2. web-app:           npm run scouting:parity
//
// Reads the Python answers from statistics-module/data/parity/scouting_search.json, runs the
// same queries through lib/scouting against the same Supabase season, and reports differences.

import { readFileSync } from "node:fs";
import path from "node:path";
import { loadSeason } from "@/lib/scouting/data";
import { traitSearch } from "@/lib/scouting/engine";
import { getSimilarPlayers } from "@/lib/scouting/similarity";
import type { Filters, Position, Rule, View } from "@/lib/scouting/types";

type PyQuery = { position: Position; rules: Rule[]; view: View; filters: Filters; scope?: string[] };
type PyRecord = Record<string, unknown> & { player_id: number };
type Fixture = {
  season: number;
  age_reference: string;
  searches: { query: PyQuery; players: PyRecord[]; removed: Record<string, number>; notes: string[]; rules: unknown[] }[];
  similarity: { player_id: number; same_foot: boolean; players: { player_id: number; score: number }[] }[];
};

const TOLERANCE = 1e-6;
const file = path.resolve(process.cwd(), "../statistics-module/data/parity/scouting_search.json");
const fixture = JSON.parse(readFileSync(file, "utf8")) as Fixture;

const problems: string[] = [];

// Python's set order for hidden risks is not fixed, so lists of those are compared as sets.
const UNORDERED = new Set(["hidden_risks"]);

function compare(where: string, expected: unknown, actual: unknown, field = "") {
  if (typeof expected === "number" && typeof actual === "number") {
    if (Math.abs(expected - actual) > TOLERANCE) problems.push(`${where}: ${expected} != ${actual}`);
    return;
  }
  if (expected === null && typeof actual === "number" && Number.isNaN(actual)) return;
  if (Array.isArray(expected) && Array.isArray(actual)) {
    if (expected.length !== actual.length) {
      problems.push(`${where}: ${expected.length} items != ${actual.length}\n    py: ${JSON.stringify(expected)}\n    ts: ${JSON.stringify(actual)}`);
      return;
    }
    if (UNORDERED.has(field)) {
      const a = [...expected].map(String).sort();
      const b = [...actual].map(String).sort();
      a.forEach((v, i) => v !== b[i] && problems.push(`${where}: "${v}" != "${b[i]}"`));
      return;
    }
    expected.forEach((v, i) => compare(`${where}[${i}]`, v, actual[i], field));
    return;
  }
  if (expected && typeof expected === "object" && actual && typeof actual === "object") {
    for (const [key, value] of Object.entries(expected)) compare(`${where}.${key}`, value, (actual as Record<string, unknown>)[key], key);
    return;
  }
  if (expected !== actual) problems.push(`${where}: ${JSON.stringify(expected)} != ${JSON.stringify(actual)}`);
}

const data = await loadSeason(fixture.season);
console.log(`Season ${fixture.season}: ${data.players.length} players`);

for (const [n, search] of fixture.searches.entries()) {
  const q = search.query;
  const label = `search ${n + 1} (${q.position} ${q.rules.map((r) => r.trait).join("+")}, ${q.view}${q.scope ? `, within ${q.scope.join("+")}` : ""})`;
  const result = traitSearch(data, q.position, q.rules, {
    view: q.view,
    filters: { ...q.filters, ageReferenceDate: fixture.age_reference },
    limit: 50,
    scope: q.scope ?? null,
  });
  const before = problems.length;
  compare(`${label} removed`, search.removed, result.removed);
  compare(`${label} notes`, search.notes, result.notes);
  compare(`${label} rules`, search.rules, result.rules);
  compare(`${label} players`, search.players, result.players);
  console.log(`${problems.length === before ? "ok  " : "FAIL"} ${label}: ${result.players.length} players`);
}

for (const case_ of fixture.similarity) {
  const label = `similar to ${case_.player_id} (same foot ${case_.same_foot})`;
  const result = await getSimilarPlayers(case_.player_id, fixture.season, { limit: 15, sameFoot: case_.same_foot });
  const before = problems.length;
  compare(label, case_.players, result.players.map((p) => ({ player_id: p.player_id, score: p.score })));
  console.log(`${problems.length === before ? "ok  " : "FAIL"} ${label}`);
}

if (problems.length) {
  console.log(`\n${problems.length} differences:`);
  for (const p of problems.slice(0, 40)) console.log(`  ${p}`);
  process.exit(1);
}
console.log("\nThe TypeScript engine matches Python.");
