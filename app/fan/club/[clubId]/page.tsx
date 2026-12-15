import Link from "next/link";
import { verifySession } from "@/lib/dal";
import {
  LEAGUES,
  SEASONS,
  CURRENT_SEASON,
  LEAGUE_VALUES,
  isLeagueValue,
  isSeasonValue,
  type LeagueValue,
  type SeasonValue,
} from "@/lib/leagues";
import { getSeasonPlayers } from "@/lib/player-stats";
import { ClubView } from "./club-view";
import shared from "../../fan-shared.module.css";

export default async function ClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<{ league?: string; season?: string }>;
}) {
  await verifySession();

  const { clubId } = await params;
  const sp = await searchParams;
  const league: LeagueValue = isLeagueValue(sp.league ?? "") ? (sp.league as LeagueValue) : LEAGUE_VALUES[0];
  const season: SeasonValue = isSeasonValue(sp.season ?? "") ? (sp.season as SeasonValue) : CURRENT_SEASON;

  // clubId is teams.id (the leaderboard links here with each row's team_id).
  const teamId = Number(clubId);
  const { players: squad, error } = Number.isInteger(teamId)
    ? await getSeasonPlayers(league, season, teamId)
    : { players: [], error: null };
  if (error) {
    console.error(`Failed to load club ${clubId} (${league} ${season}):`, error);
  }

  const leagueLabel = LEAGUES.find((l) => l.value === league)?.label ?? league;
  const seasonLabel = SEASONS.find((s) => s.value === season)?.label ?? season;

  return (
    <div className={shared.shell}>
      <header className={shared.topbar}>
        <Link href="/fan" className={shared.brand}>
          <span className={shared.brandMark}>N</span>
          <span>NOVA SOLUTION</span>
        </Link>
        <Link
          href={`/fan/leaderboard?league=${league}&season=${season}`}
          className={shared.backLink}
          aria-label="Back to leaderboard"
        >
          ←
        </Link>
      </header>
      <main className={shared.main}>
        <ClubView
          squad={squad}
          league={league}
          season={season}
          leagueLabel={leagueLabel}
          seasonLabel={seasonLabel}
        />
      </main>
    </div>
  );
}
