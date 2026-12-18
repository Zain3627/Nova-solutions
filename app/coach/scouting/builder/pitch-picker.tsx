"use client";

import type { Position } from "@/lib/scouting/types";
import { POSITION_PLURAL } from "@/lib/scouting/format";

// The position picker: a pitch seen from the side, split into four zones.
// Each zone is a real button (keyboard and screen readers get "Defenders, 312 players").

const ZONES: { position: Position; span: string; token: string }[] = [
  { position: "G", span: "col-span-2", token: "GK" },
  { position: "D", span: "col-span-3", token: "DEF" },
  { position: "M", span: "col-span-3", token: "MID" },
  { position: "F", span: "col-span-3", token: "FWD" },
];

export function PitchPicker({
  value,
  counts,
  onChange,
}: {
  value: Position | null;
  counts: Record<Position, number>;
  onChange: (position: Position) => void;
}) {
  return (
    <div
      data-tour="scouting-pitch"
      className="relative overflow-hidden rounded-3xl border-4 border-edge shadow-[0_8px_0_var(--edge)]"
    >
      <div aria-hidden className="nova-grass absolute inset-0" />
      <svg aria-hidden viewBox="0 0 1100 420" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none" stroke="white" strokeOpacity="0.75" strokeWidth="4">
        <rect x="14" y="14" width="1072" height="392" />
        <path d="M550 14v392" />
        <circle cx="550" cy="210" r="62" />
        <path d="M14 110h150v200H14M14 160h55v100H14M1086 110H936v200h150M1086 160h-55v100h55" />
      </svg>
      <div role="radiogroup" aria-label="Position" className="relative grid min-h-56 grid-cols-11 sm:min-h-64">
        {ZONES.map((zone) => {
          const selected = value === zone.position;
          return (
            <button
              key={zone.position}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(zone.position)}
              className={[
                zone.span,
                "group relative flex cursor-pointer flex-col items-center justify-center gap-2 border-r-2 border-dashed border-white/40 px-1 py-6 last:border-r-0",
                "transition-colors duration-150 focus-visible:z-10 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-ring",
                selected ? "bg-primary/80" : "hover:bg-white/15",
              ].join(" ")}
            >
              <span
                className={[
                  "grid size-14 place-items-center rounded-full border-4 border-edge font-display text-base italic font-black shadow-[0_5px_0_var(--edge)] transition-transform duration-150 sm:size-16 sm:text-lg",
                  selected ? "scale-110 bg-white text-[#202d4d]" : "bg-[#202d4d] text-white group-hover:-translate-y-1",
                ].join(" ")}
              >
                {zone.token}
              </span>
              <span className="text-center font-display text-lg italic font-black text-white [text-shadow:0_2px_0_var(--edge)] sm:text-2xl">
                {POSITION_PLURAL[zone.position]}
              </span>
              <span className="rounded-full border-2 border-edge bg-white px-2 text-xs font-bold text-[#202d4d]">
                {counts[zone.position]} players
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
