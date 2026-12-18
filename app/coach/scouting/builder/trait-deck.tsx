"use client";

import { useState } from "react";
import { GROUPS, GROUP_ORDER, isStyle, traitsForPosition } from "@/lib/scouting/catalogue";
import type { Position } from "@/lib/scouting/types";

// The trait deck: one tab per group of traits, each trait a chip to tap into the build.

export const MAX_TRAITS = 8;

export function TraitDeck({
  position,
  chosen,
  onAdd,
}: {
  position: Position;
  chosen: string[];
  onAdd: (trait: string) => void;
}) {
  const traits = traitsForPosition(position);
  const groups = GROUP_ORDER.filter((g) => traits.some((t) => GROUPS[t.category] === g));
  const [tab, setTab] = useState(groups[0]);
  const active = groups.includes(tab) ? tab : groups[0];
  const full = chosen.length >= MAX_TRAITS;

  return (
    <div data-tour="scouting-deck" className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-5 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-2xl italic font-black">Trait deck</h3>
        <span className="text-sm font-semibold text-muted-foreground">
          {chosen.length}/{MAX_TRAITS} in your build
        </span>
      </div>
      <div role="tablist" aria-label="Trait groups" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {groups.map((g) => {
          const count = traits.filter((t) => GROUPS[t.category] === g && chosen.includes(t.key)).length;
          return (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={g === active}
              onClick={() => setTab(g)}
              className={[
                "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-[3px] border-edge px-3 py-1 text-sm font-bold whitespace-nowrap",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                g === active ? "bg-secondary text-secondary-foreground shadow-[0_3px_0_var(--edge)]" : "bg-background/40 hover:bg-background/70",
              ].join(" ")}
            >
              {g}
              {count > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-white">{count}</span>}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" aria-label={active} className="flex flex-wrap gap-2.5">
        {traits
          .filter((t) => GROUPS[t.category] === active)
          .map((t) => {
            const picked = chosen.includes(t.key);
            const style = isStyle(t);
            return (
              <button
                key={t.key}
                type="button"
                disabled={picked || full}
                onClick={() => onAdd(t.key)}
                title={t.warning || undefined}
                className={[
                  "group flex cursor-pointer items-center gap-2 rounded-xl border-[3px] border-edge px-3 py-2 text-left font-semibold transition-[translate,box-shadow] duration-100",
                  "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  picked
                    ? "cursor-default bg-ready text-white shadow-none"
                    : "bg-white text-[#202d4d] shadow-[0_4px_0_var(--edge)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50",
                ].join(" ")}
              >
                <span aria-hidden className="font-display text-lg italic font-black leading-none">
                  {picked ? "✓" : "+"}
                </span>
                <span>{t.label}</span>
                {style && (
                  <span className="rounded-md bg-analysing px-1.5 text-[11px] font-bold uppercase tracking-wide text-white">style</span>
                )}
              </button>
            );
          })}
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="rounded-md bg-analysing px-1.5 text-[11px] font-bold uppercase tracking-wide text-white">style</span>{" "}
        traits have no good or bad end: you choose whether you want more or less of it.
      </p>
    </div>
  );
}
