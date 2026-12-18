import Link from "next/link";
import { redirect } from "next/navigation";
import { CoachSays } from "@/components/coach/coach";
import { PageHeader } from "@/components/ui/back-link";
import { buttonClass } from "@/components/ui/button";
import { getCoach } from "@/lib/coach";
import { searchable } from "@/lib/scouting/catalogue";
import { ageReference, availableSeasons, loadSeason } from "@/lib/scouting/data";
import { SearchError, scopeOf, traitSearch } from "@/lib/scouting/engine";
import { POSITION_PLURAL, euro, seasonLabel } from "@/lib/scouting/format";
import { playerInfo } from "@/lib/scouting/profile";
import { parseQuery, queryString, type SearchQuery } from "@/lib/scouting/query";
import type { SearchResult } from "@/lib/scouting/types";
import { ScoutingEmpty } from "../empty";
import { ResultCard } from "./result-card";

// Trait search results: the search runs on the server (lib/scouting, the TypeScript port of
// the Python engine) from the query in the URL.

const STEP = 24; // players per "show more"
const MAX_LIMIT = 240;

function filterChips(query: SearchQuery, clubName: string, leagueNames: Map<string, string>, scoped: boolean): string[] {
  const f = query.filters;
  const names = (f.leagues ?? []).map((slug) => leagueNames.get(slug) ?? slug);
  const across = scoped ? names.join(", ") : "all leagues";
  const chips: string[] = [query.view === "own" ? `Compared within his own league${scoped ? ` (${names.join(", ")})` : ""}` : `Compared across ${across}`];
  if (f.minAge != null || f.maxAge != null) chips.push(`Age ${f.minAge ?? "any"}–${f.maxAge ?? "any"}`);
  if (f.foot) chips.push(`${f.foot} foot (or both)`);
  if (f.maxValue != null) chips.push(`Up to ${euro(f.maxValue)}`);
  if (f.minHeight != null) chips.push(`${f.minHeight} cm+`);
  if (f.minMinutes != null) chips.push(`${f.minMinutes}+ minutes`);
  if (query.excludeOwnClub) chips.push(`No ${clubName} players`);
  return chips;
}

function findings(result: SearchResult, position: string): { pose: "celebrate" | "point" | "shrug"; text: string } {
  const [top, second, third] = result.players;
  if (!top) {
    return { pose: "shrug", text: "No player passed all your limits. Loosen a filter or two and try again." };
  }
  const next = [second, third].filter(Boolean).map((p) => p!.player_name);
  return {
    pose: top.score >= 90 ? "celebrate" : "point",
    text:
      `${top.player_name} (${top.team_name}) fits your build best: match score ${Math.round(top.score)}, ` +
      `better than ${Math.trunc(top.score_percentile)}% of the ${position} I scored.` +
      (next.length ? ` ${next.join(" and ")} ${next.length > 1 ? "are" : "is"} next.` : "") +
      " Flip a card for my full report.",
  };
}

export default async function ScoutingResultsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const params = await searchParams;
  const query = parseQuery(params);
  const asked = Number(params.limit);
  const limit = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_LIMIT) : STEP;
  const edit = `/coach/scouting?${queryString(query)}`;
  if (!query.position || query.rules.length === 0) redirect(edit);

  const seasons = await availableSeasons().catch(() => [] as number[]);
  if (seasons.length === 0) return <ScoutingEmpty text="I can't find any scouting data right now. Try again in a minute." />;
  const season = query.season !== null && seasons.includes(query.season) ? query.season : seasons[0];
  const data = await loadSeason(season);

  let result: SearchResult;
  try {
    result = traitSearch(data, query.position, query.rules, {
      view: query.view,
      // The chosen leagues decide who is scored and who players are compared with.
      scope: query.filters.leagues,
      filters: {
        ...query.filters,
        leagues: null,
        excludeTeamId: query.excludeOwnClub ? coach.club.teamId : null,
        ageReferenceDate: ageReference(season),
      },
      limit,
      info: (row) => playerInfo(row, season),
    });
  } catch (error) {
    if (error instanceof SearchError) {
      return <ScoutingEmpty pose="confused" text={`I couldn't run that search: ${error.message}.`} href={edit} action="Fix the search" />;
    }
    throw error;
  }

  const plural = POSITION_PLURAL[query.position];
  const leagueNames = new Map(data.players.map((r) => [String(r.competition), String(r.competition_name)]));
  const scoped = scopeOf(data.players.filter((r) => r.player_position === query.position), query.filters.leagues).length > 0;
  const removedTotal = Object.values(result.removed).reduce((s, n) => s + n, 0);
  const passed = result.poolSize - removedTotal;
  const said = findings(result, plural.toLowerCase());

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 pb-16 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader back={edit} backLabel="Edit search" kicker={`Scouting · ${seasonLabel(season)}`} title={`Best-fit ${plural.toLowerCase()}`} />
        <Link href={edit} className={buttonClass("secondary", "sm")}>
          Edit search
        </Link>
      </div>

      <section className="flex flex-col gap-3 rounded-3xl border-4 border-edge bg-card p-5 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-6">
        <h2 className="font-display text-2xl italic font-black">Your build</h2>
        <ul className="flex flex-wrap gap-2">
          {result.rules.map((r) => (
            <li key={r.trait} className="flex items-center gap-2 rounded-xl border-[3px] border-edge bg-white px-3 py-1.5 font-semibold text-[#202d4d]">
              <span aria-hidden>{r.direction === "higher" ? "▲" : "▼"}</span>
              {searchable(r.trait).label}
              <span className="flex items-end gap-0.5" aria-label={`importance ${r.weight} of 5`}>
                {[1, 2, 3, 4, 5].map((w) => (
                  <span key={w} className={`w-1.5 rounded-sm ${w <= r.weight ? "bg-primary" : "bg-[#e3e8f2]"}`} style={{ height: 4 + w * 3 }} />
                ))}
              </span>
              <span className="text-sm text-[#44506e]">{Math.round(r.share)}%</span>
            </li>
          ))}
        </ul>
        <ul className="flex flex-wrap gap-2 text-sm font-semibold text-muted-foreground">
          {filterChips(query, coach.club.name, leagueNames, scoped).map((c) => (
            <li key={c} className="rounded-full border-2 border-current px-2.5 py-0.5">
              {c}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid items-end gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div aria-live="polite">
          <CoachSays pose={said.pose} height={200} crop="bust">
            {said.text}
          </CoachSays>
        </div>
        <dl className="grid grid-cols-3 gap-3">
          {[
            [result.poolSize, `${plural} scored`],
            [passed, "passed your limits"],
            [result.players.length, "on the cards"],
          ].map(([value, label]) => (
            <div key={String(label)} className="flex flex-col items-center gap-1 rounded-2xl border-4 border-edge bg-[#202d4d] p-3 text-center text-white shadow-[0_6px_0_var(--edge)]">
              <dd className="font-display text-4xl italic font-black">{value}</dd>
              <dt className="text-xs font-bold leading-tight text-white/80">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {(removedTotal > 0 || result.notes.length > 0) && (
        <details className="group rounded-2xl border-[3px] border-edge bg-card p-4 text-card-foreground">
          <summary className="cursor-pointer font-display text-xl italic font-black">
            Things to know about this search <span className="text-sm font-semibold not-italic text-muted-foreground">({result.notes.length} notes{removedTotal ? `, ${removedTotal} players left out` : ""})</span>
          </summary>
          <div className="mt-3 grid gap-5 md:grid-cols-2">
            <ul className="flex flex-col gap-1.5 text-sm">
              {result.notes.map((n) => (
                <li key={n} className="rounded-lg bg-background/40 px-3 py-2">
                  {n}
                </li>
              ))}
            </ul>
            {removedTotal > 0 && (
              <div className="flex flex-col gap-1.5 text-sm">
                <span className="font-semibold">Left out, and why</span>
                <ul className="flex flex-col gap-1">
                  {Object.entries(result.removed)
                    .sort((a, b) => b[1] - a[1])
                    .map(([reason, n]) => (
                      <li key={reason} className="flex justify-between gap-3 rounded-lg bg-background/40 px-3 py-1.5">
                        <span>{reason.replace(/^filter: /, "Filter: ")}</span>
                        <b>{n}</b>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      )}

      {result.players.length > 0 && (
        <ul className="grid items-start gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {result.players.map((p) => (
            <ResultCard key={p.player_id} player={p} view={query.view} season={season} position={plural.toLowerCase()} />
          ))}
        </ul>
      )}

      {passed > result.players.length && result.players.length < MAX_LIMIT && (
        <div className="flex flex-col items-center gap-2">
          <Link href={`/coach/scouting/results?${queryString(query)}&limit=${limit + STEP}`} scroll={false} className={buttonClass("secondary")}>
            Show more players
          </Link>
          <span className="text-sm font-semibold text-muted-foreground">
            Showing {result.players.length} of {passed}
          </span>
        </div>
      )}
    </div>
  );
}
