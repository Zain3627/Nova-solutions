import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/back-link";
import { getCoach } from "@/lib/coach";
import { getMatchesWithTeam, getTeam } from "@/lib/opponents";
import { PickMatches } from "./pick-matches";

// Opponents, step 3: tick this team's Ready matches, then "Write report".
export default async function NewReportPage({ params }: { params: Promise<{ teamId: string }> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const teamId = Number((await params).teamId);
  const team = Number.isFinite(teamId) ? await getTeam(teamId) : null;
  if (!team) notFound();
  const matches = await getMatchesWithTeam(team.id, true);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader back={`/coach/opponents/${team.id}`} backLabel={`Back to ${team.name}`} kicker="New report" title={team.name} />
      <PickMatches teamId={team.id} teamName={team.name} matches={matches} />
    </div>
  );
}
