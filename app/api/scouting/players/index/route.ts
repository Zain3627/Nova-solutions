import { NextRequest, NextResponse } from "next/server";
import { availableSeasons } from "@/lib/scouting/data";
import { playerIndex } from "@/lib/scouting/profile";

// Every scouting player of a season as a compact list, for the quick search box: the browser
// downloads it once and filters as the coach types, with no request per keystroke.
export async function GET(request: NextRequest) {
  try {
    const seasons = await availableSeasons();
    const asked = Number(request.nextUrl.searchParams.get("season"));
    const season = seasons.includes(asked) ? asked : seasons[0];
    if (season === undefined) return NextResponse.json({ season: null, players: [] });
    return NextResponse.json(
      { season, players: await playerIndex(season) },
      { headers: { "Cache-Control": "private, max-age=600" } }
    );
  } catch (error) {
    console.error("Scouting player index failed:", error);
    return NextResponse.json({ season: null, players: [] }, { status: 500 });
  }
}
