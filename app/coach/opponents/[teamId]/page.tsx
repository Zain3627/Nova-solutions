import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CoachSays } from "@/components/coach/coach";
import { MatchMini } from "@/components/match-mini";
import { PageHeader } from "@/components/ui/back-link";
import { buttonClass } from "@/components/ui/button";
import { TeamBadge } from "@/components/ui/team-badge";
import { getCoach } from "@/lib/coach";
import { getReportsAbout, getTeam } from "@/lib/opponents";

// Opponents, step 2 (Website.pdf decision 60): one team's past reports,
// newest first, each with the matches it used.

const REPORT_LOOK = {
  writing: { text: "Writing…", cls: "bg-analysing text-white" },
  ready: { text: "Ready", cls: "bg-ready text-edge" },
  failed: { text: "Failed", cls: "bg-[#c8102e] text-white" },
} as const;

function cairoDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export default async function OpponentPage({ params }: { params: Promise<{ teamId: string }> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const teamId = Number((await params).teamId);
  const team = Number.isFinite(teamId) ? await getTeam(teamId) : null;
  if (!team) notFound();
  const reports = await getReportsAbout(team.id);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader back="/coach/opponents" backLabel="Back to opponents" kicker="Opponent" title={team.name} />

      <section className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground shadow-[0_8px_0_var(--edge)]">
        <div className="flex items-center gap-5">
          <TeamBadge name={team.name} code={team.name.slice(0, 3).toUpperCase()} logoUrl={team.logo} size={84} />
          <div className="flex flex-col">
            <span className="font-display text-3xl italic font-black leading-tight">{team.name}</span>
            <span className="text-muted-foreground">
              {reports.length === 0 ? "No reports yet" : `${reports.length} report${reports.length > 1 ? "s" : ""}`}
            </span>
          </div>
        </div>
        <Link href={`/coach/opponents/${team.id}/new`} className={buttonClass()}>
          New report
        </Link>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="font-display text-3xl italic font-black">Reports</h2>
        {reports.length === 0 ? (
          <div className="flex justify-center rounded-3xl border-4 border-dashed border-edge bg-card p-10">
            <CoachSays pose="clipboard" height={200}>
              {`No reports about ${team.name} yet. Press "New report" and pick the matches to use.`}
            </CoachSays>
          </div>
        ) : (
          <ol className="flex flex-col gap-6">
            {reports.map((r, i) => (
              <li key={r.reportId} className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="font-display text-2xl italic font-black">
                      Report from {cairoDate(r.createdAt)}
                      {i === 0 && <span className="ml-3 align-middle text-sm not-italic font-semibold text-primary">Newest</span>}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Uses {r.matches.length} match{r.matches.length === 1 ? "" : "es"}
                    </span>
                  </div>
                  <span className={`rounded-full border-2 border-edge px-3 py-0.5 text-sm font-semibold ${REPORT_LOOK[r.status].cls}`}>
                    {REPORT_LOOK[r.status].text}
                  </span>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {r.matches.map((m) => (
                    <MatchMini key={m.uploadId} m={m} />
                  ))}
                </div>
                <Link href={`/coach/reports/${r.reportId}`} className="self-start font-semibold text-primary underline-offset-2 hover:underline">
                  Open report <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
