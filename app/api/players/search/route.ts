import { NextRequest, NextResponse } from "next/server";
import { isLeagueValue, isSeasonValue } from "@/lib/leagues";
import { searchSeasonPlayers } from "@/lib/player-stats";

// Backs the compare-page autocomplete and quick-add suggestions. With no `q`
// it returns the league/season's top-rated players (good defaults to suggest);
// with `q` it filters by a partial, case-insensitive name match.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const league = params.get("league") ?? "";
  const season = params.get("season") ?? "";
  const q = (params.get("q") ?? "").trim();

  if (!isLeagueValue(league) || !isSeasonValue(season)) {
    return NextResponse.json({ players: [] }, { status: 400 });
  }

  const { players, error } = await searchSeasonPlayers(league, season, q, 8);
  if (error) {
    console.error("Player search failed:", error);
    return NextResponse.json({ players: [] }, { status: 500 });
  }

  return NextResponse.json({ players });
}
