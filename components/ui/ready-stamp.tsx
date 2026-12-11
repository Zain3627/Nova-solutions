// "Ready!" stamp + green speed-line flash (Website.pdf decisions 20 and 53).
// Wrap a match card with it; when `show` turns true the word pops in once
// and green streaks flash behind the card. Off for people who ask their
// device for less motion (motion-reduce).

type ReadyStampProps = { show: boolean; children: React.ReactNode };

const lines = [
  { top: "22%", left: "-6%", width: "38%" },
  { top: "40%", left: "-12%", width: "30%" },
  { top: "64%", left: "-4%", width: "34%" },
  { top: "30%", right: "-10%", width: "32%" },
  { top: "56%", right: "-6%", width: "36%" },
];

export function ReadyStamp({ show, children }: ReadyStampProps) {
  return (
    <div className="relative isolate">
      {show &&
        lines.map((l, i) => (
          <span
            key={i}
            aria-hidden
            className="absolute -z-10 h-1.5 rounded-full bg-ready motion-safe:animate-[nova-streak_0.7s_ease-out_both]"
            style={{ ...l, animationDelay: `${i * 60}ms` }}
          />
        ))}
      {children}
      {show && (
        <span
          role="status"
          className="pointer-events-none absolute -bottom-8 -right-3 rotate-[-8deg] font-display text-6xl italic font-black leading-none text-white [-webkit-text-stroke:4px_var(--edge)] [paint-order:stroke_fill] [text-shadow:0_6px_0_var(--edge)] motion-safe:animate-[nova-stamp_0.45s_cubic-bezier(.2,1.6,.4,1)_both]"
        >
          Ready!
        </span>
      )}
    </div>
  );
}
