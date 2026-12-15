import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Coach, CoachSays } from "@/components/coach/coach";
import { matchPill } from "@/components/match-mini";
import { PageHeader } from "@/components/ui/back-link";
import { StatusPill } from "@/components/ui/status-pill";
import { TeamBadge } from "@/components/ui/team-badge";
import { getCoach } from "@/lib/coach";
import { matchMood } from "@/lib/match-mood";
import { getMatch } from "@/lib/opponents";

// One real match (from uploaded_matches). Nova's numbers for it (momentum,
// formation...) come from the result tables once analysis is connected.
export default async function MatchPage({ params }: { params: Promise<{ uploadId: string }> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const id = Number((await params).uploadId);
  const m = Number.isFinite(id) ? await getMatch(id) : null;
  if (!m) notFound();
  const mood = m.status === "analysing" ? null : matchMood(m, coach.club.teamId);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader back="/coach/opponents" backLabel="Back to opponents" kicker="Match" title={`${m.home.name} vs ${m.away.name}`} />
      <section className="flex items-center justify-between gap-4 rounded-3xl border-4 border-edge bg-white p-6 text-[#202d4d] shadow-[0_8px_0_var(--edge)] sm:p-8">
        <div className="flex min-w-0 flex-col items-center gap-2">
          <TeamBadge name={m.home.name} code={m.home.name.slice(0, 3).toUpperCase()} logoUrl={m.home.logo} size={80} />
          <span className="mt-2 text-center font-semibold">{m.home.name}</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <span className="font-display text-5xl italic font-black leading-none">
            {m.homeGoals} – {m.awayGoals}
          </span>
          <span className="text-sm text-[#44506e]">{m.date}</span>
          <StatusPill status={matchPill(m.status)} />
        </div>
        <div className="flex min-w-0 flex-col items-center gap-2">
          <TeamBadge name={m.away.name} code={m.away.name.slice(0, 3).toUpperCase()} logoUrl={m.away.logo} size={80} />
          <span className="mt-2 text-center font-semibold">{m.away.name}</span>
        </div>
      </section>
      {m.status === "name_teams" && (
        <Link href={`/coach/matches/${m.uploadId}/teams`} className="self-start font-semibold text-primary underline-offset-2 hover:underline">
          Name the teams of this match <span aria-hidden>→</span>
        </Link>
      )}
      <div className="flex flex-col items-center gap-4 rounded-3xl border-4 border-dashed border-edge bg-card p-8 text-center text-muted-foreground">
        {mood ? (
          <CoachSays pose={mood.pose} height={200}>
            {mood.line}
          </CoachSays>
        ) : (
          <Coach pose={m.status === "analysing" ? "watch" : "thinking"} height={200} />
        )}
        <p>Nova&apos;s analysis of this match (momentum, formation, events) will show here once results are connected.</p>
      </div>
    </div>
  );
}
