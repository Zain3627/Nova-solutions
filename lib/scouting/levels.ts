// Reference levels for one position: all-league or own-league, with the flat-trait fallback
// (port of search/levels.py).
//
// A trait is "flat" in a group when every player there has the same level (most players have
// a zero count, so the robust scale has no spread). Its level is then replaced by the
// tie-aware percentile of the raw value, so a weight on it counts.

import { column, keys, pooledLevel } from "./prepare";
import { groupIndices, groupTransform, isNum, nunique, rank, type Series } from "./stats";
import type { Direction, Row, View } from "./types";

export const VIEWS: View[] = ["all", "own"];

export type TraitLevels = { level: Series; flat: boolean };

const rawPercentile = (values: Series) => rank(values, "average", true).map((v) => v * 100);

function withFlatFallback(level: Series, raw: Series): [Series, boolean] {
  if (nunique(level) <= 1 && nunique(raw) > 1) {
    const pct = rawPercentile(raw);
    return [raw.map((v, i) => (isNum(v) ? pct[i] : NaN)), true];
  }
  return [level, false];
}

// Levels for one trait over one position's players (pool holds a single position).
// recompute: the pool is a subset of the leagues (a scoped search), so the all-league level is
// recomputed over the pool instead of read from the stored position-wide level.
export function traitLevels(pool: Row[], key: string, view: View, recompute = false): TraitLevels {
  if (!VIEWS.includes(view)) throw new Error(`View must be one of ${VIEWS.join(", ")}`);
  const raw = column(pool, `raw_${key}`);
  if (view === "all") {
    const stored = recompute ? pooledLevel(pool, key) : column(pool, `trait_level_${key}`);
    const [level, flat] = withFlatFallback(stored, raw);
    return { level: level.map((v, i) => (isNum(raw[i]) ? v : NaN)), flat };
  }
  const pooled = pooledLevel(pool, key, ["competition"]);
  const level: Series = pool.map(() => NaN);
  let anyFlat = false;
  for (const indices of groupIndices(keys(pool, "competition")).values()) {
    const [part, flat] = withFlatFallback(indices.map((i) => pooled[i]), indices.map((i) => raw[i]));
    indices.forEach((i, k) => (level[i] = part[k]));
    anyFlat ||= flat;
  }
  return { level: level.map((v, i) => (isNum(raw[i]) ? v : NaN)), flat: anyFlat };
}

// 0–100 trait score: 100 means exactly what the coach asked for.
export const scoreFromLevel = (level: Series, direction: Direction | "higher" | "lower"): Series =>
  direction === "higher" ? level : level.map((v) => 100 - v);

function shareBelow(values: Series): Series {
  const count = values.filter(isNum).length;
  return rank(values, "min").map((r) => ((r - 1) / Math.max(count, 1)) * 100);
}

function shareAtOrBelow(values: Series): Series {
  const count = values.filter(isNum).length;
  return rank(values, "max").map((r) => (r / Math.max(count, 1)) * 100);
}

// "Better than X%": share of the pool (or of each group) with a strictly lower value.
export function percentile(values: Series, groups?: readonly unknown[]): Series {
  return groups ? groupTransform(values, groups, shareBelow) : shareBelow(values);
}

// Share of the pool (or each group) with a value at or below this one; ties count fully.
export function percentileAtOrBelow(values: Series, groups?: readonly unknown[]): Series {
  return groups ? groupTransform(values, groups, shareAtOrBelow) : shareAtOrBelow(values);
}
