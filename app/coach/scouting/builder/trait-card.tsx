"use client";

import { isStyle, searchable } from "@/lib/scouting/catalogue";
import type { Rule } from "@/lib/scouting/types";

// One trait in the build: its weight as 1–5 power pips, and for style traits the end
// the coach wants (more or less of it). Directional traits show which end is better.

export function TraitCard({
  rule,
  share,
  onChange,
  onRemove,
}: {
  rule: Rule;
  share: number;
  onChange: (rule: Rule) => void;
  onRemove: () => void;
}) {
  const trait = searchable(rule.trait);
  const style = isStyle(trait);
  return (
    <li className="flex flex-col gap-3 rounded-2xl border-[3px] border-edge bg-white p-4 text-[#202d4d] shadow-[0_5px_0_var(--edge)] motion-safe:animate-[nova-stamp_0.35s_cubic-bezier(.2,1.6,.4,1)_both]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="font-display text-xl italic font-black leading-tight">{trait.label}</span>
          {trait.warning && <span className="text-xs text-[#44506e]">{trait.warning}</span>}
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${trait.label}`}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-2 border-edge bg-[#f2f4f8] font-black hover:bg-[#ffd9cc] focus-visible:outline-4 focus-visible:outline-ring"
        >
          ×
        </button>
      </div>

      {style ? (
        <div role="radiogroup" aria-label={`${trait.label}: which end`} className="grid grid-cols-2 overflow-hidden rounded-xl border-[3px] border-edge text-sm font-bold">
          {(["high", "low"] as const).map((end) => (
            <button
              key={end}
              type="button"
              role="radio"
              aria-checked={rule.end === end}
              onClick={() => onChange({ ...rule, end })}
              className={[
                "cursor-pointer px-2 py-1.5 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-ring",
                end === "low" ? "border-l-[3px] border-edge" : "",
                rule.end === end ? "bg-analysing text-white" : "bg-[#f2f4f8] hover:bg-[#e3e8f2]",
              ].join(" ")}
            >
              {end === "high" ? "▲ More of it" : "▼ Less of it"}
            </button>
          ))}
        </div>
      ) : (
        <span className="self-start rounded-full border-2 border-edge bg-ready px-2.5 py-0.5 text-xs font-bold text-white">
          {trait.direction === "higher" ? "▲ Higher is better" : "▼ Lower is better"}
        </span>
      )}

      <div className="flex items-center justify-between gap-3">
        <div role="radiogroup" aria-label={`${trait.label}: importance`} className="flex items-end gap-1.5">
          {[1, 2, 3, 4, 5].map((w) => (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={rule.weight === w}
              aria-label={`Importance ${w} of 5`}
              onClick={() => onChange({ ...rule, weight: w })}
              className={[
                "w-5 cursor-pointer rounded-md border-2 border-edge transition-[translate,background-color] duration-100 hover:-translate-y-0.5",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                w <= rule.weight ? "bg-primary" : "bg-[#e3e8f2]",
              ].join(" ")}
              style={{ height: 12 + w * 4 }}
            />
          ))}
        </div>
        <span className="text-right text-xs font-bold text-[#44506e]">
          <span className="font-display text-2xl italic font-black text-[#202d4d]">{Math.round(share)}%</span>
          <br />
          of the score
        </span>
      </div>
    </li>
  );
}
