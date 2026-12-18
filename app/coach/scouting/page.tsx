import { redirect } from "next/navigation";
import { Coach } from "@/components/coach/coach";
import { ScoutingTour } from "@/components/scouting/scouting-tour";
import { PageHeader } from "@/components/ui/back-link";
import { getCoach } from "@/lib/coach";
import { verifySession } from "@/lib/dal";
import { LEAGUES } from "@/lib/leagues";
import { availableSeasons, loadSeason } from "@/lib/scouting/data";
import { seasonLabel } from "@/lib/scouting/format";
import { parseQuery } from "@/lib/scouting/query";
import type { Position } from "@/lib/scouting/types";
import { SearchBuilder } from "./builder/builder";
import { ScoutingEmpty } from "./empty";
import { ScoutingSearchForm } from "./search-form";

// Scouting home: quick name search, and the "build your player" trait search.
// ?pos=...&rules=... (from "Edit search") fills the builder with an earlier search.

export default async function ScoutingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const user = await verifySession();
  const initial = parseQuery(await searchParams);

  let seasons: number[];
  try {
    seasons = await availableSeasons();
  } catch (error) {
    console.error(error);
    return <ScoutingEmpty text="I can't reach the scouting data right now. Try again in a minute." />;
  }
  if (seasons.length === 0) return <ScoutingEmpty text="No scouting data has been loaded yet. Run the scouting pipeline first." />;
  const season = initial.season !== null && seasons.includes(initial.season) ? initial.season : seasons[0];
  const data = await loadSeason(season);

  const counts: Record<Position, number> = { G: 0, D: 0, M: 0, F: 0 };
  const leagueNames = new Map<string, string>();
  for (const row of data.players) {
    counts[row.player_position as Position]++;
    leagueNames.set(String(row.competition), String(row.competition_name));
  }
  const leagues = [...leagueNames]
    .map(([slug, name]) => ({ slug, name, icon: LEAGUES.find((l) => l.value === slug)?.icon ?? null }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 pb-16 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader back="/coach" backLabel="Back to overview" kicker="Recruitment lab" title="Scouting intelligence" />
        <ScoutingTour seen={user.user_metadata?.scouting_tour_seen === true} />
      </div>

      <section className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-5">
          <h2 className="font-display text-4xl italic font-black leading-[1.05] sm:text-5xl">
            Find the player
            <br />
            your system <span className="text-primary">needs.</span>
          </h2>
          <p className="max-w-xl text-lg text-muted-foreground">
            {data.players.length.toLocaleString("en")} players from {leagues.length} leagues, scored on more than 70 traits. Look one
            up by name, or build the profile you want below.
          </p>
          <ScoutingSearchForm season={season} />
        </div>
        <div className="hidden lg:block">
          <Coach pose="watch" height={260} crop="bust" />
        </div>
      </section>

      <SearchBuilder
        initial={{ ...initial, season }}
        counts={counts}
        leagues={leagues}
        clubName={coach.club.name}
        seasonText={seasonLabel(season)}
      />
    </div>
  );
}
