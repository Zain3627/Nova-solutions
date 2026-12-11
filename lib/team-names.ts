// Team names differ between sources ("Liverpool" vs "Liverpool FC",
// "Al Ahly" vs "Al Ahly FC"). This key lets them match.
export function teamKey(name: string) {
  return name
    .toLowerCase()
    .replace(/\b(fc|cf|afc|sc|sk)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
