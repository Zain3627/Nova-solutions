// Stat bar out of 100, like a player card (Website.pdf decision 51).
// Example: <StatBar label="Pressing" value={80} />

type StatBarProps = { label: string; value: number };

export function StatBar({ label, value }: StatBarProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between font-semibold">
        <span>{label}</span>
        <span className="font-display text-xl italic font-black">{v}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v}
        className="h-5 overflow-hidden rounded-full border-[3px] border-edge bg-edge"
      >
        <div className="h-full rounded-full bg-ready" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
