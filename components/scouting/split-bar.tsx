import { SIMILARITY_WEIGHTS } from "@/lib/scouting/format";

// The similarity score in three parts: playing style (player), team context and league context.
// Each part is its weight × its cosine; a negative part (opposite style) shows as an empty slot.

const PARTS = [
  { key: "player", label: "Style", colour: "bg-primary" },
  { key: "team", label: "Team", colour: "bg-analysing" },
  { key: "league", label: "League", colour: "bg-ready" },
] as const;

export function SplitBar({
  player,
  team,
  league,
  weights,
}: {
  player: number;
  team: number;
  league: number;
  weights?: readonly [number, number, number]; // style, team, league (scaled to add up to 1)
}) {
  const values = { player, team, league };
  const sum = weights ? weights[0] + weights[1] + weights[2] : 0;
  const share = weights && sum > 0
    ? { player: weights[0] / sum, team: weights[1] / sum, league: weights[2] / sum }
    : SIMILARITY_WEIGHTS;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-4 overflow-hidden rounded-full border-[3px] border-edge bg-[#e3e8f2]" role="img"
        aria-label={PARTS.map((p) => `${p.label} ${Math.round(100 * values[p.key])}%`).join(", ")}>
        {PARTS.map((p) => (
          <span key={p.key} className={p.colour} style={{ width: `${Math.max(0, share[p.key] * values[p.key]) * 100}%` }} />
        ))}
      </div>
      <div className="flex justify-between gap-2 text-[11px] font-bold text-[#44506e]">
        {PARTS.map((p) => (
          <span key={p.key} className="flex items-center gap-1">
            <span aria-hidden className={`size-2.5 rounded-full border border-edge ${p.colour}`} />
            {p.label} {Math.round(100 * values[p.key])}
          </span>
        ))}
      </div>
    </div>
  );
}
