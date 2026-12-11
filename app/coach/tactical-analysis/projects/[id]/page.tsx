import { redirect } from "next/navigation";
import { getCoach } from "@/lib/coach";
import { getClubsForLeague } from "@/lib/clubs";
import { COACH_LEAGUES } from "@/lib/leagues";
import { teamKey } from "@/lib/team-names";
import { ReportView } from "./report-view";

// One match report: finds team logos by name, then shows the report.
export default async function MatchReportPage() {
  const coach = await getCoach();
  if (!coach) redirect("/");

  const logos: Record<string, string> = {};
  for (const league of COACH_LEAGUES) {
    for (const club of getClubsForLeague(league.value)) logos[teamKey(club.name)] = club.logo;
  }

  return (
    <ReportView
      logos={logos}
      myClub={{ name: coach.club.name, logo: coach.club.iconId ? `/club-icons/${coach.club.iconId}.png` : null }}
    />
  );
}
