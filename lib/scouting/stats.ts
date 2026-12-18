// Number helpers that behave like the pandas / Python calls the search engine uses.
// A "series" is a plain number array aligned with a row array; NaN = missing.

export type Series = number[];

export const isNum = (v: number) => !Number.isNaN(v);

export function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isNaN(n) ? NaN : n;
  }
  return NaN;
}

// pandas Series.median (NaN skipped; NaN when empty): the middle value, or the mean of the two.
export function median(values: Series): number {
  const sorted = values.filter(isNum).sort((a, b) => a - b);
  const n = sorted.length;
  if (n === 0) return NaN;
  const mid = Math.floor(n / 2);
  return n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// pandas Series.quantile with the default linear interpolation (numpy's lerp, same rounding).
export function quantile(values: Series, q: number): number {
  const sorted = values.filter(isNum).sort((a, b) => a - b);
  if (sorted.length === 0) return NaN;
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const t = position - lower;
  if (t === 0) return sorted[lower];
  const a = sorted[lower];
  const b = sorted[lower + 1];
  const diff = b - a;
  return t >= 0.5 ? b - diff * (1 - t) : a + diff * t;
}

export function nunique(values: Series): number {
  return new Set(values.filter(isNum)).size;
}

// pandas Series.rank (NaN stays NaN; ties by average, min or max).
export function rank(values: Series, method: "average" | "min" | "max" = "average", pct = false): Series {
  const order = values.map((v, i) => [v, i] as const).filter(([v]) => isNum(v)).sort((a, b) => a[0] - b[0]);
  const out: Series = values.map(() => NaN);
  const count = order.length;
  let start = 0;
  while (start < count) {
    let end = start;
    while (end + 1 < count && order[end + 1][0] === order[start][0]) end++;
    const value = method === "min" ? start + 1 : method === "max" ? end + 1 : (start + end + 2) / 2;
    for (let k = start; k <= end; k++) out[order[k][1]] = pct ? value / count : value;
    start = end + 1;
  }
  return out;
}

// Row indices of each group, in order of first appearance (groupby with dropna=False).
export function groupIndices(keys: readonly unknown[]): Map<string, number[]> {
  const groups = new Map<string, number[]>();
  keys.forEach((key, i) => {
    const name = key === null || key === undefined || (typeof key === "number" && Number.isNaN(key)) ? "\u0000NaN" : String(key);
    const list = groups.get(name);
    if (list) list.push(i);
    else groups.set(name, [i]);
  });
  return groups;
}

// groupby(keys).transform(fn): fn gets one group's values and returns them transformed.
export function groupTransform(values: Series, keys: readonly unknown[], fn: (group: Series) => Series): Series {
  const out: Series = values.map(() => NaN);
  for (const indices of groupIndices(keys).values()) {
    const result = fn(indices.map((i) => values[i]));
    indices.forEach((i, k) => (out[i] = result[k]));
  }
  return out;
}

// Pearson correlation over the pairs where both are present (pandas Series.corr).
export function pearson(a: Series, b: Series): number {
  const xs: number[] = [];
  const ys: number[] = [];
  a.forEach((x, i) => {
    if (isNum(x) && isNum(b[i])) {
      xs.push(x);
      ys.push(b[i]);
    }
  });
  const n = xs.length;
  if (n < 2) return NaN;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return NaN;
  return Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
}

// ---------- Python rounding and formatting ----------
// Python rounds the exact binary value and breaks exact ties to even; JavaScript's
// toFixed breaks them upward. Both functions below follow Python.

function roundDecimal(x: number, digits: number): { sign: string; text: string } {
  const sign = x < 0 || Object.is(x, -0) ? "-" : "";
  const exact = Math.abs(x).toFixed(100); // the exact decimal expansion of the double
  const point = exact.indexOf(".");
  const whole = exact.slice(0, point);
  const fraction = exact.slice(point + 1);
  const kept = whole + fraction.slice(0, digits);
  const rest = fraction.slice(digits).replace(/0+$/, "");
  let roundUp = false;
  if (rest.length > 0) {
    if (rest[0] > "5") roundUp = true;
    else if (rest[0] === "5") roundUp = rest.length > 1 || Number(kept[kept.length - 1]) % 2 === 1;
  }
  let digitsText = kept;
  if (roundUp) {
    const chars = digitsText.split("");
    let i = chars.length - 1;
    while (i >= 0) {
      if (chars[i] === "9") {
        chars[i] = "0";
        i--;
      } else {
        chars[i] = String(Number(chars[i]) + 1);
        break;
      }
    }
    digitsText = (i < 0 ? "1" : "") + chars.join("");
  }
  const intPart = digitsText.slice(0, digitsText.length - digits).replace(/^0+(?=\d)/, "") || "0";
  const fracPart = digits > 0 ? digitsText.slice(digitsText.length - digits) : "";
  return { sign, text: fracPart ? `${intPart}.${fracPart}` : intPart };
}

// f"{x:.{digits}f}"
export function fmt(x: number, digits: number): string {
  if (Number.isNaN(x)) return "nan";
  if (!Number.isFinite(x)) return x > 0 ? "inf" : "-inf";
  const { sign, text } = roundDecimal(x, digits);
  return sign + text;
}

// round(x, digits)
export function pyRound(x: number, digits = 0): number {
  if (!Number.isFinite(x)) return x;
  const { sign, text } = roundDecimal(x, digits);
  const value = Number(text);
  return sign ? -value : value;
}

// int(x): truncation toward zero.
export const pyInt = (x: number) => Math.trunc(x);
