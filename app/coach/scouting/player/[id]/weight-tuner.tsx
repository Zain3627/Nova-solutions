"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";


// Tune what "similar" means: how much playing style, team context and league context count.
// The sliders are relative (they are scaled to add up to 100%). Moving one updates the URL
// (?w=style,team,league) after a short pause, and the server re-ranks from cached candidates.

import { DEFAULT_WEIGHTS } from "@/lib/scouting/format";

const PRESETS: { label: string; weights: [number, number, number] }[] = [
  { label: "Balanced (default)", weights: DEFAULT_WEIGHTS },
  { label: "Style only", weights: [100, 0, 0] },
  { label: "Style + team", weights: [60, 40, 0] },
  { label: "Same kind of team", weights: [30, 70, 0] },
  { label: "Same kind of league", weights: [40, 20, 40] },
];

const SLIDERS = [
  { label: "Playing style", hint: "how he plays", colour: "accent-[var(--primary)]", dot: "bg-primary" },
  { label: "Team context", hint: "the style of his team", colour: "accent-[var(--analysing)]", dot: "bg-analysing" },
  { label: "League context", hint: "the kind of league", colour: "accent-[var(--ready)]", dot: "bg-ready" },
] as const;

export function WeightTuner({ initial }: { initial: [number, number, number] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [weights, setWeights] = useState(initial);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const total = weights[0] + weights[1] + weights[2];

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function apply(next: [number, number, number], delay: number) {
    setWeights(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const query = new URLSearchParams(params.toString());
      const isDefault = next.every((w, i) => w === DEFAULT_WEIGHTS[i]);
      if (isDefault || next.every((w) => w === 0)) query.delete("w");
      else query.set("w", next.join(","));
      query.delete("limit");
      startTransition(() => router.replace(`${pathname}?${query.toString()}`, { scroll: false }));
    }, delay);
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-5 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-2xl italic font-black">Tune the similarity</h3>
        <span role="status" className="text-sm font-semibold text-muted-foreground">
          {pending ? "Re-ranking…" : "Drag a slider or pick a preset"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const on = p.weights.every((w, i) => w === weights[i]);
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={on}
              onClick={() => apply(p.weights, 0)}
              className={[
                "cursor-pointer rounded-full border-[3px] border-edge px-3 py-1 text-sm font-bold",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                on ? "bg-primary text-white shadow-[0_3px_0_var(--edge)]" : "bg-white text-[#202d4d] hover:bg-[#f2f4f8]",
              ].join(" ")}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {SLIDERS.map((s, i) => {
          const share = total > 0 ? Math.round((100 * weights[i]) / total) : 0;
          return (
            <label key={s.label} className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className={`size-3 rounded-full border-2 border-edge ${s.dot}`} />
                  {s.label}
                </span>
                <span className="font-display text-2xl italic font-black">{share}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={weights[i]}
                aria-valuetext={`${share}% of the score`}
                onChange={(e) => {
                  const next = [...weights] as [number, number, number];
                  next[i] = Number(e.target.value);
                  apply(next, 350);
                }}
                className={`h-3 w-full cursor-pointer ${s.colour}`}
              />
              <span className="text-xs text-muted-foreground">{s.hint}</span>
            </label>
          );
        })}
      </div>
      {total === 0 && <p className="text-sm font-semibold text-primary">All sliders are at zero, so the default weights are used.</p>}
    </div>
  );
}
