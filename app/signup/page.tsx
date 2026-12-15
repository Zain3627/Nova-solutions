import { Suspense } from "react";
import { COACH_LEAGUES } from "@/lib/leagues";
import { getClubsForLeague } from "@/lib/clubs";
import { SignupForm } from "./signup-form";

export default async function SignupPage() {
  const leagues = await Promise.all(
    COACH_LEAGUES.map(async (league) => ({
      value: league.value,
      label: league.label,
      icon: league.icon,
      clubs: await getClubsForLeague(league.value),
    }))
  );

  return (
    <Suspense>
      <SignupForm leagues={leagues} />
    </Suspense>
  );
}
