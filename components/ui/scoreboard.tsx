// Match score as two chunky scoreboard tiles. Each number pops in, one
// after the other, then a light shine sweeps across it (off for people who
// ask their device for less motion).

function Tile({ value, delay }: { value: number; delay: number }) {
  return (
    <span
      className="relative grid h-16 w-14 place-items-center overflow-hidden rounded-xl border-[3px] border-edge bg-[#202d4d] font-display text-4xl italic font-black text-white shadow-[0_5px_0_var(--edge)] motion-safe:animate-[nova-stamp_0.45s_cubic-bezier(.2,1.6,.4,1)_both]"
      style={{ animationDelay: `${delay}ms` }}
    >
      {value}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-white/35 motion-safe:animate-[nova-shine_1.6s_ease-in-out_both]"
        style={{ animationDelay: `${delay + 450}ms` }}
      />
    </span>
  );
}

export function Scoreboard({ home, away }: { home: number; away: number }) {
  return (
    <span className="flex items-center gap-2" role="img" aria-label={`Score ${home} to ${away}`}>
      <Tile value={home} delay={0} />
      <span aria-hidden className="font-display text-3xl italic font-black text-[#202d4d]">
        –
      </span>
      <Tile value={away} delay={180} />
    </span>
  );
}
