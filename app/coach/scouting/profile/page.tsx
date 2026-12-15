import Link from "next/link";
import { Coach } from "@/components/coach/coach";
import {
  CURRENT_SEASON,
  isLeagueValue,
  isSeasonValue,
  type LeagueValue,
  type SeasonValue,
} from "@/lib/leagues";
import { findSeasonPlayer } from "@/lib/player-stats";
import type { PlayerStatRow } from "@/lib/stats";
import { PlayerProfileView } from "./profile-view";
import styles from "../../coach.module.css";

export default async function PlayerProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; league?: string; season?: string }>;
}) {
  const sp = await searchParams;
  const name = (sp.name ?? "").trim();
  const league: LeagueValue = isLeagueValue(sp.league ?? "") ? (sp.league as LeagueValue) : "premier_league";
  const season: SeasonValue = isSeasonValue(sp.season ?? "") ? (sp.season as SeasonValue) : CURRENT_SEASON;

  let player: PlayerStatRow | null = null;
  let queryFailed = false;

  if (name) {
    const result = await findSeasonPlayer(league, season, name);
    if (result.error) {
      console.error(`Failed to load player "${name}" (${league} ${season}):`, result.error);
      queryFailed = true;
    }
    player = result.player;
  }

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <div>
          <span>RECRUITMENT LAB</span>
          <h1>{player ? player.player_name : "Player profile"}</h1>
        </div>
        <Link href="/coach/scouting" className={styles.backLink} aria-label="Back to scouting">←</Link>
      </header>

      {!name && (
        <section className={styles.activityPanel}>
          <div>
            <span className={styles.kicker}>NO PLAYER SELECTED</span>
            <h3>Search for a player to open their profile</h3>
            <p>Go back to Scouting and type an exact player name to load their full statistical profile.</p>
          </div>
        </section>
      )}

      {name && !player && (
        <section className={styles.activityPanel}>
          <div>
            <span className={styles.kicker}>NO MATCH FOUND</span>
            <h3>&ldquo;{name}&rdquo; wasn&apos;t found</h3>
            <p>
              {queryFailed
                ? "The player lookup failed — check the Supabase connection and try again."
                : "No player with that exact name was found in the current league/season. Full fuzzy search is on the roadmap."}
            </p>
          </div>
          <Coach pose="shrug" height={200} />
        </section>
      )}

      {player && <PlayerProfileView player={player} league={league} season={season} />}
    </div>
  );
}
