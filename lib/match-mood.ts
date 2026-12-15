import type { CoachPose } from "@/components/coach/coach";
import type { MatchCard } from "@/lib/opponents";

// How the coach takes a result, from the club's side. null if the club didn't play.
export function matchMood(m: MatchCard, teamId: number | null): { pose: CoachPose; line: string } | null {
  const home = m.home.id === teamId;
  if (!home && m.away.id !== teamId) return null;
  const margin = (m.homeGoals - m.awayGoals) * (home ? 1 : -1);
  if (margin > 0) return { pose: "celebrate", line: "Great win! Let's see what worked." };
  if (margin < 0) return { pose: "encourage", line: "Tough one. Let's find what to fix." };
  return { pose: "thinking", line: "A draw. Let's find the difference." };
}
