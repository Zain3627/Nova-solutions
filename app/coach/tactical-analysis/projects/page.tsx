import { redirect } from "next/navigation";
import { getCoach } from "@/lib/coach";
import { getClubsForLeague } from "@/lib/clubs";
import { COACH_LEAGUES } from "@/lib/leagues";
import { teamKey } from "@/lib/team-names";
import { ProjectsList } from "./projects-list";

// Match projects page: finds each team's logo by name, then shows the list.
export default async function MatchProjectsPage() {
  const coach = await getCoach();
  if (!coach) redirect("/");

  const logos: Record<string, string> = {};
  for (const league of COACH_LEAGUES) {
    for (const club of getClubsForLeague(league.value)) logos[teamKey(club.name)] = club.logo;
  }

  return (
    <ProjectsList
      logos={logos}
      myClub={{ name: coach.club.name, logo: coach.club.iconId ? `/club-icons/${coach.club.iconId}.png` : null }}
    />
  );
}
