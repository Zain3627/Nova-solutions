import { notFound, redirect } from "next/navigation";
import { MatchMini } from "@/components/match-mini";
import { PageHeader } from "@/components/ui/back-link";
import { TeamBadge } from "@/components/ui/team-badge";
import { AutoRefresh } from "@/components/auto-refresh";
import { getCoach } from "@/lib/coach";
import { getReport, getTeam } from "@/lib/opponents";

// One report (Website.pdf decision 62): the report page Nova wrote (one HTML file,
// passed through ./file from the Nova API) + the matches it used. Report pages stay calm.
export default async function ReportPage({ params }: { params: Promise<{ reportId: string }> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const id = Number((await params).reportId);
  const report = Number.isFinite(id) ? await getReport(id) : null;
  if (!report) notFound();
  const team = await getTeam(report.aboutTeamId);
  const created = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(report.createdAt),
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        back={`/coach/opponents/${report.aboutTeamId}`}
        backLabel={`Back to ${team?.name ?? "opponent"}`}
        kicker={`Report · ${created}`}
        title={team ? `${team.name} report` : "Report"}
      />

      {report.status === "writing" && <AutoRefresh seconds={10} />}
      <section className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground sm:p-8">
        <div className="flex items-center gap-4">
          {team && <TeamBadge name={team.name} code={team.name.slice(0, 3).toUpperCase()} logoUrl={team.logo} size={64} />}
          <h2 className="font-display text-2xl italic font-black">Full report</h2>
        </div>
        {report.status === "ready" && report.fileAddress ? (
          <iframe
            src={`/coach/reports/${report.reportId}/file`}
            title={`${team?.name ?? "Team"} report`}
            className="h-[80vh] w-full rounded-2xl border-4 border-edge bg-white"
          />
        ) : report.status === "failed" ? (
          <p className="text-muted-foreground">Writing this report failed. Nova&apos;s team has been told.</p>
        ) : (
          <div className="flex flex-col items-start gap-2">
            <span className="rounded-full border-2 border-edge bg-analysing px-3 py-0.5 text-sm font-semibold text-white">Writing…</span>
            <p className="text-muted-foreground">
              Nova is writing this report. It will appear here when it&apos;s ready.
            </p>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="font-display text-3xl italic font-black">Matches used</h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {report.matches.map((m) => (
            <MatchMini key={m.uploadId} m={m} />
          ))}
        </div>
      </section>
    </div>
  );
}
