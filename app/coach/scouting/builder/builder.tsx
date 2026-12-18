"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CoachSays } from "@/components/coach/coach";
import type { CoachPose } from "@/components/coach/coach";
import { Button } from "@/components/ui/button";
import { isStyle, searchable } from "@/lib/scouting/catalogue";
import { POSITION_PLURAL } from "@/lib/scouting/format";
import { queryString, type SearchQuery } from "@/lib/scouting/query";
import type { Position, Rule } from "@/lib/scouting/types";
import { FiltersPanel, type LeagueOption } from "./filters-panel";
import { PitchPicker } from "./pitch-picker";
import { TraitCard } from "./trait-card";
import { TraitDeck } from "./trait-deck";

// "Build your player": position on the pitch, traits from the deck, weights, filters, Search.
// The whole search goes into the results page's URL.

function guide(query: SearchQuery): { pose: CoachPose; text: string } {
  if (!query.position) return { pose: "point-down", text: "Hi coach! Tap a position on the pitch to start your search." };
  if (query.rules.length === 0) {
    return { pose: "explain", text: `${POSITION_PLURAL[query.position]} it is. Now tap the traits you want from the trait deck.` };
  }
  const open = query.rules.find((r) => isStyle(searchable(r.trait)) && !r.end);
  if (open) return { pose: "thinking", text: `${searchable(open.trait).label} is a style trait: tell me if you want more or less of it.` };
  if (query.rules.length === 1) {
    return { pose: "idea", text: "Good start. Add more traits to make a full profile, and use the power bars to say what matters most." };
  }
  return { pose: "thumbs-up", text: "Nice build! Add filters if you like, then press Search players." };
}

export function SearchBuilder({
  initial,
  counts,
  leagues,
  clubName,
  seasonText,
}: {
  initial: SearchQuery;
  counts: Record<Position, number>;
  leagues: LeagueOption[];
  clubName: string;
  seasonText: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initial);
  const [pending, startTransition] = useTransition();
  const totalWeight = query.rules.reduce((s, r) => s + r.weight, 0);
  const ready = query.position !== null && query.rules.length > 0 && query.rules.every((r) => !isStyle(searchable(r.trait)) || r.end);
  const tip = guide(query);

  function setPosition(position: Position) {
    // Keep the traits that also exist for the new position.
    const rules = query.rules.filter((r) => searchable(r.trait).positions.includes(position));
    setQuery({ ...query, position, rules });
  }

  function addTrait(trait: string) {
    setQuery({ ...query, rules: [...query.rules, { trait, weight: 3, end: null }] });
  }

  function updateRule(index: number, rule: Rule) {
    setQuery({ ...query, rules: query.rules.map((r, i) => (i === index ? rule : r)) });
  }

  function removeRule(index: number) {
    setQuery({ ...query, rules: query.rules.filter((_, i) => i !== index) });
  }

  function search() {
    if (!ready) return;
    startTransition(() => router.push(`/coach/scouting/results?${queryString(query)}`));
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl italic font-black">
            <span className="mr-2 text-primary">1</span>Pick a position
          </h2>
          <span className="text-sm font-semibold text-muted-foreground">Season {seasonText}</span>
        </div>
        <PitchPicker value={query.position} counts={counts} onChange={setPosition} />
      </section>

      <div aria-live="polite" className="flex justify-center">
        <CoachSays pose={pending ? "laptop" : tip.pose} height={170} crop="bust">
          {pending ? "Scouting every league for you…" : tip.text}
        </CoachSays>
      </div>

      {query.position && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-3xl italic font-black">
            <span className="mr-2 text-primary">2</span>Build the profile
          </h2>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <TraitDeck position={query.position} chosen={query.rules.map((r) => r.trait)} onAdd={addTrait} />
            <div data-tour="scouting-build" className="flex flex-col gap-3 rounded-3xl border-4 border-dashed border-primary p-4 sm:p-5">
              <h3 className="font-display text-2xl italic font-black">Your build</h3>
              {query.rules.length === 0 ? (
                <p className="py-8 text-center text-muted-foreground">Traits you tap in the deck land here.</p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {query.rules.map((rule, i) => (
                    <TraitCard
                      key={rule.trait}
                      rule={rule}
                      share={(100 * rule.weight) / totalWeight}
                      onChange={(r) => updateRule(i, r)}
                      onRemove={() => removeRule(i)}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {query.position && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-3xl italic font-black">
            <span className="mr-2 text-primary">3</span>Set the limits
          </h2>
          <FiltersPanel query={query} leagues={leagues} clubName={clubName} onChange={setQuery} />
        </section>
      )}

      <div className="sticky bottom-4 z-20 flex justify-center">
        <Button data-tour="scouting-search" onClick={search} disabled={!ready || pending} className="min-w-72">
          {pending ? "Scouting…" : "Search players"} <span aria-hidden>→</span>
        </Button>
      </div>
    </div>
  );
}
