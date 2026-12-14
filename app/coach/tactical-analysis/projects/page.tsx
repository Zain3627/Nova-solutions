import Link from "next/link";
import { redirect } from "next/navigation";
import { MatchMini, matchPill } from "@/components/match-mini";
import { AutoRefresh } from "@/components/auto-refresh";
import { PageHeader } from "@/components/ui/back-link";
import { StatusPill } from "@/components/ui/status-pill";
import { getCoach } from "@/lib/coach";
import { getClubMatches } from "@/lib/opponents";

// Match projects: every match the club uploaded, newest first, with its status
// (uploaded_matches.status, written by the Nova API and workers). A match waiting
// for its team names links to the naming page; a ready match to its match page.
// The list refreshes itself while a match is still on its way.

const WORKING = new Set(["uploading", "uploaded", "analysing"]);

export default async function MatchProjectsPage() {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const matches = await getClubMatches();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader back="/coach/tactical-analysis" backLabel="Back to tactical analysis" kicker="Match lab" title="Match projects" />
      {matches.some((m) => WORKING.has(m.status)) && <AutoRefresh seconds={10} />}

      {matches.length === 0 ? (
        <p className="rounded-3xl border-4 border-dashed border-edge bg-card p-10 text-center text-muted-foreground">
          No matches uploaded yet.
        </p>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {matches.map((m) => (
            <li key={m.uploadId} className="flex min-w-0 flex-col gap-2">
              <MatchMini m={m} link={m.status === "ready"} />
              <div className="flex flex-wrap items-center gap-3 px-1">
                <StatusPill status={matchPill(m.status)} />
                {m.status === "name_teams" && (
                  <Link href={`/coach/matches/${m.uploadId}/teams`} className="font-semibold text-primary underline-offset-2 hover:underline">
                    Name the teams <span aria-hidden>→</span>
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
