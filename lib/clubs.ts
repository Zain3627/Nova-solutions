import "server-only";

import { createClient } from "@/lib/supabase/server";
import { teamLogo } from "@/lib/opponents";
import { readAll } from "@/lib/player-stats";
import type { LeagueValue } from "@/lib/leagues";

// The clubs a coach can pick at sign-up: every team with a stats row in the
// league's active season (competition_seasons.is_active).

export type Club = {
  id: string; // SofaScore team id (teams.source_id), also the club-icons file name
  name: string;
  logo: string | null;
};

export async function getClubsForLeague(league: LeagueValue): Promise<Club[]> {
  const supabase = await createClient();

  const { data: seasons, error: seasonError } = await supabase
    .from("competition_seasons")
    .select("id, competitions!inner(slug)")
    .eq("competitions.slug", league)
    .eq("is_active", true);
  if (seasonError) console.error(`Active season lookup failed for ${league}:`, seasonError.message);
  const seasonIds = (seasons ?? []).map((s) => s.id as number);
  if (!seasonIds.length) return [];

  const { rows, error } = await readAll<{ team_id: number }>((from, to) =>
    supabase
      .from("player_competition_season_stats")
      .select("team_id")
      .in("competition_season_id", seasonIds)
      .order("team_id")
      .range(from, to)
  );
  if (error) console.error(`Club lookup failed for ${league}:`, error);
  const teamIds = [...new Set(rows.map((r) => r.team_id))];
  if (!teamIds.length) return [];

  const { data: teams } = await supabase
    .from("teams")
    .select("name, source_id")
    .in("id", teamIds)
    .order("name");

  return (teams ?? []).map((t) => ({
    id: String(t.source_id),
    name: t.name,
    logo: teamLogo(t.source_id),
  }));
}
