// Star badge with a number, like a game level (Website.pdf decision 56).
// Used for "uploads left this month".

type StarBadgeProps = { value: number; label: string; size?: number };

const star = "M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z";

export function StarBadge({ value, label, size = 120 }: StarBadgeProps) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${value} ${label}`}>
        <path d={star} fill="var(--edge)" transform="translate(0 5)" />
        <path d={star} fill="var(--analysing)" stroke="#ffffff" strokeWidth={5} strokeLinejoin="round" />
      </svg>
      <span
        aria-hidden
        className="absolute inset-0 grid place-items-center pt-[8%] font-display italic font-black text-white [-webkit-text-stroke:3px_var(--edge)] [paint-order:stroke_fill]"
        style={{ fontSize: size * 0.36 }}
      >
        {value}
      </span>
    </span>
  );
}
