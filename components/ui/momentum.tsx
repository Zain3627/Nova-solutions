// Match momentum strip (idea from FotMob's "attack momentum"): one bar per
// 5 minutes, up = home team pushing, down = away team pushing.
// values: numbers from -1 (away) to 1 (home).

export function Momentum({ values, homeName, awayName }: { values: number[]; homeName: string; awayName: string }) {
  const w = 100 / values.length;
  return (
    <figure className="flex w-full flex-col gap-1">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-10 w-full" role="img" aria-label={`Match momentum: up bars ${homeName}, down bars ${awayName}`}>
        <line x1="0" y1="20" x2="100" y2="20" stroke="#202d4d" strokeOpacity="0.25" strokeWidth="0.6" />
        {values.map((v, i) => {
          const h = Math.abs(v) * 18;
          return (
            <rect
              key={i}
              x={i * w + w * 0.15}
              width={w * 0.7}
              y={v >= 0 ? 20 - h : 20}
              height={Math.max(h, 0.6)}
              rx="0.6"
              fill={v >= 0 ? "var(--primary)" : "var(--analysing)"}
            />
          );
        })}
      </svg>
      <figcaption className="flex justify-between text-xs text-[#44506e]">
        <span>0&apos;</span>
        <span>Momentum</span>
        <span>90&apos;</span>
      </figcaption>
    </figure>
  );
}
