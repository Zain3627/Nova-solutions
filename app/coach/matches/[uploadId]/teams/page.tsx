import { notFound, redirect } from "next/navigation";
import { CoachSays } from "@/components/coach/coach";
import { PageHeader } from "@/components/ui/back-link";
import { StatusPill } from "@/components/ui/status-pill";
import { matchPill } from "@/components/match-mini";
import { getCoach } from "@/lib/coach";
import { getMatch } from "@/lib/opponents";
import { NameTeamsForm } from "./name-teams-form";

// Naming the teams: Nova only knows team 0 (red boxes) and team 1 (blue boxes).
// The coach looks at 3 pictures from the match and says which real team is team 0.
export default async function NameTeamsPage({ params }: { params: Promise<{ uploadId: string }> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const id = Number((await params).uploadId);
  const m = Number.isFinite(id) ? await getMatch(id) : null;
  if (!m) notFound();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader back="/coach/tactical-analysis/projects" backLabel="Back to match projects" kicker="Name the teams" title={`${m.home.name} vs ${m.away.name}`} />
      {m.status !== "name_teams" ? (
        <div className="flex flex-col items-start gap-3 rounded-3xl border-4 border-edge bg-card p-6">
          <StatusPill status={matchPill(m.status)} />
          <p className="text-muted-foreground">
            {m.status === "ready" ? "The teams of this match are already named." : "The teams can be named once Nova has analysed this match."}
          </p>
        </div>
      ) : (
        <>
          <CoachSays pose="whistle" height={180}>
            Look at the pictures, then tell me which team is in the red boxes.
          </CoachSays>
          <p className="max-w-2xl text-lg">
            Nova marked one team with <b className="text-[#c8102e]">red boxes (0)</b> and the other with{" "}
            <b className="text-[#1e6fd9]">blue boxes (1)</b>. Which team is team 0?
          </p>
          <div className="grid gap-4 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              // eslint-disable-next-line @next/next/no-img-element -- a private picture passed through our own route
              <img
                key={n}
                src={`/coach/matches/${m.uploadId}/frames/${n}`}
                alt={`Picture ${n} of the match with every player boxed as team 0 or team 1`}
                className="w-full rounded-2xl border-4 border-edge bg-white"
              />
            ))}
          </div>
          <NameTeamsForm uploadId={m.uploadId} home={m.home} away={m.away} />
        </>
      )}
    </div>
  );
}
