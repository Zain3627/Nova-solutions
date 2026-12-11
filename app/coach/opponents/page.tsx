import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/back-link";
import { TeamBadge } from "@/components/ui/team-badge";
import { getCoach } from "@/lib/coach";
import { getLeagueTeams, getLeagues, getTeamLeagueId } from "@/lib/opponents";
import { createClient } from "@/lib/supabase/server";

// Opponents, step 1 (Website.pdf decision 60): pick a league, see its teams.
export default async function OpponentsPage({ searchParams }: { searchParams: Promise<{ league?: string }> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const { league: slug } = await searchParams;

  const leagues = await getLeagues();
  // Default tab = the league of the coach's own club (e.g. Al Ahly -> Egyptian Premier League).
  const supabase = await createClient();
  const { data: club } = await supabase.from("customer_clubs").select("team_id").eq("club_id", coach.club.clubId).maybeSingle();
  const ownLeague = club ? await getTeamLeagueId(club.team_id) : null;
  const current = leagues.find((l) => l.slug === slug) ?? leagues.find((l) => l.id === ownLeague) ?? leagues[0];
  const teams = current ? await getLeagueTeams(current.id) : [];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader back="/coach" backLabel="Back to overview" kicker="Reports" title="Opponents" />

      <nav aria-label="Leagues" className="flex flex-wrap gap-3">
        {leagues.map((l) => {
          const on = l.id === current?.id;
          return (
            <Link
              key={l.id}
              href={`/coach/opponents?league=${l.slug}`}
              aria-current={on ? "page" : undefined}
              className={[
                "flex min-h-11 items-center rounded-full border-[3px] border-edge px-4 text-sm font-semibold no-underline transition-[translate,box-shadow] duration-100",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                on ? "translate-y-1 bg-primary text-white shadow-[0_1px_0_var(--edge)]" : "bg-card text-card-foreground shadow-[0_5px_0_var(--edge)]",
              ].join(" ")}
            >
              {l.name}
            </Link>
          );
        })}
      </nav>

      <section className="flex flex-col gap-5">
        <h2 className="font-display text-3xl italic font-black">{current?.name ?? "Teams"}</h2>
        {teams.length === 0 ? (
          <p className="rounded-3xl border-4 border-dashed border-edge bg-card p-10 text-center text-muted-foreground">
            No teams listed for this league this season.
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-5">
            {teams.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/coach/opponents/${t.id}`}
                  className="flex h-full flex-col items-center gap-4 rounded-2xl border-4 border-edge bg-card px-3 py-5 text-center text-card-foreground no-underline shadow-[0_6px_0_var(--edge)] transition-[translate,box-shadow] duration-100 hover:-translate-y-1 hover:shadow-[0_10px_0_var(--edge)] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  <TeamBadge name={t.name} code={t.name.slice(0, 3).toUpperCase()} logoUrl={t.logo} size={72} />
                  <span className="font-semibold leading-tight">{t.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
