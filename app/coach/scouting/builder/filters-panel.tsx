"use client";

import type { SearchQuery } from "@/lib/scouting/query";

// Who to compare with (view and leagues) and football constraints. The leagues decide who is
// scored and compared; the other filters run after scoring, so they never change a score.

export type LeagueOption = { slug: string; name: string; icon: string | null };

type FiltersValue = SearchQuery["filters"];

const VALUES = [
  { label: "Any", value: null },
  { label: "€2M", value: 2e6 },
  { label: "€5M", value: 5e6 },
  { label: "€10M", value: 1e7 },
  { label: "€25M", value: 2.5e7 },
  { label: "€50M", value: 5e7 },
];
const HEIGHTS = [null, 170, 175, 180, 185, 190];
const MINUTES = [null, 450, 900, 1350, 1800];

function Segmented<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={[
              "cursor-pointer rounded-lg border-[3px] border-edge px-2.5 py-1 text-sm font-bold",
              "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
              value === o.value ? "bg-primary text-white shadow-[0_3px_0_var(--edge)]" : "bg-white text-[#202d4d] hover:bg-[#f2f4f8]",
            ].join(" ")}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function AgeInput({ label, value, onChange }: { label: string; value: number | null | undefined; onChange: (v: number | null) => void }) {
  return (
    <label className="flex flex-col items-center gap-1 text-xs font-semibold text-muted-foreground">
      {label}
      <input
        type="number"
        min={15}
        max={45}
        inputMode="numeric"
        value={value ?? ""}
        placeholder="–"
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className="h-12 w-20 rounded-xl border-[3px] border-edge bg-white text-center font-display text-2xl italic font-black text-[#202d4d] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </label>
  );
}

export function FiltersPanel({
  query,
  leagues,
  clubName,
  onChange,
}: {
  query: SearchQuery;
  leagues: LeagueOption[];
  clubName: string;
  onChange: (query: SearchQuery) => void;
}) {
  const f = query.filters;
  const set = (patch: Partial<FiltersValue>) => onChange({ ...query, filters: { ...f, ...patch } });
  const selected = new Set(f.leagues ?? []);
  const toggleLeague = (slug: string) => {
    const next = new Set(selected);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    set({ leagues: [...next] });
  };

  return (
    <div data-tour="scouting-filters" className="flex flex-col gap-6 rounded-3xl border-4 border-edge bg-card p-5 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-6">
      <h3 className="font-display text-2xl italic font-black">Filters</h3>

      <Segmented
        label="Compare each player with"
        options={[
          { label: "All leagues", value: "all" },
          { label: "His own league", value: "own" },
        ]}
        value={query.view}
        onChange={(view) => onChange({ ...query, view: view as SearchQuery["view"] })}
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">
          Leagues to search and compare within{" "}
          <span className="text-muted-foreground">· {selected.size === 0 ? "all" : `${selected.size} chosen: players are scored against these leagues only`}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {leagues.map((l) => {
            const on = selected.has(l.slug);
            return (
              <button
                key={l.slug}
                type="button"
                aria-pressed={on}
                onClick={() => toggleLeague(l.slug)}
                className={[
                  "flex cursor-pointer items-center gap-2 rounded-full border-[3px] border-edge py-1 pl-1 pr-3 text-sm font-bold",
                  "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  on ? "bg-primary text-white shadow-[0_3px_0_var(--edge)]" : "bg-white text-[#202d4d] hover:bg-[#f2f4f8]",
                ].join(" ")}
              >
                <span className="grid size-7 place-items-center rounded-full bg-white">
                  {l.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.icon} alt="" className="size-5 object-contain" />
                  ) : (
                    <span aria-hidden>⚽</span>
                  )}
                </span>
                {l.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Age</span>
          <div className="flex items-end gap-2">
            <AgeInput label="from" value={f.minAge} onChange={(minAge) => set({ minAge })} />
            <span aria-hidden className="pb-2 font-display text-2xl italic font-black">–</span>
            <AgeInput label="to" value={f.maxAge} onChange={(maxAge) => set({ maxAge })} />
          </div>
        </div>
        <Segmented
          label="Preferred foot"
          options={[
            { label: "Any", value: null },
            { label: "Left", value: "Left" },
            { label: "Right", value: "Right" },
          ]}
          value={f.foot ?? null}
          onChange={(foot) => set({ foot })}
        />
        <Segmented label="Highest market value" options={VALUES} value={f.maxValue ?? null} onChange={(maxValue) => set({ maxValue })} />
        <Segmented
          label="Minimum height"
          options={HEIGHTS.map((h) => ({ label: h ? `${h} cm` : "Any", value: h }))}
          value={f.minHeight ?? null}
          onChange={(minHeight) => set({ minHeight })}
        />
        <Segmented
          label="Minutes played this season"
          options={MINUTES.map((m) => ({ label: m ? `${m}+` : "Any", value: m }))}
          value={f.minMinutes ?? null}
          onChange={(minMinutes) => set({ minMinutes })}
        />
        <label className="flex cursor-pointer items-center gap-3 self-end text-sm font-semibold">
          <input
            type="checkbox"
            checked={query.excludeOwnClub}
            onChange={(e) => onChange({ ...query, excludeOwnClub: e.target.checked })}
            className="size-6 cursor-pointer accent-[var(--primary)]"
          />
          Leave out {clubName} players
        </label>
      </div>
    </div>
  );
}
