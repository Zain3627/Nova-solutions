import { verifySession } from "@/lib/dal";
import { CURRENT_SEASON, LEAGUE_VALUES, isLeagueValue, isSeasonValue } from "@/lib/leagues";
import { getSeasonPlayers } from "@/lib/player-stats";
import { FanView } from "../fan-view";

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ league?: string; season?: string }>;
}) {
  const user = await verifySession();

  const sp = await searchParams;
  const rawLeague = sp.league ?? "";
  const rawSeason = sp.season ?? "";
  const league = isLeagueValue(rawLeague) ? rawLeague : LEAGUE_VALUES[0];
  const season = isSeasonValue(rawSeason) ? rawSeason : CURRENT_SEASON;

  const { players, error } = await getSeasonPlayers(league, season);
  if (error) {
    console.error(`Failed to load ${league} ${season} players:`, error);
  }

  return (
    <FanView
      league={league}
      season={season}
      players={players}
      email={user.email ?? "Fan"}
      displayName={String(user.user_metadata?.display_name ?? user.email?.split("@")[0] ?? "Fan")}
      initialTheme={user.user_metadata?.theme === "light" || user.user_metadata?.theme === "dark" ? user.user_metadata.theme : undefined}
    />
  );
}
