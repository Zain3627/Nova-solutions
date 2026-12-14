import "server-only";

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@/lib/supabase/server";

// Leagues, teams and reports for the Opponents pages (Website.pdf 60-62).
// Leagues and teams come from Zain's lists (competitions, competition_seasons,
// teams; who plays where from player_competition_season_stats); reports from our
// reports + report_matches tables.

let iconFiles: Set<string> | null = null;
export function teamLogo(sourceId: number | null | undefined): string | null {
  if (sourceId == null) return null;
  iconFiles ??= new Set(readdirSync(join(process.cwd(), "public", "club-icons")));
  return iconFiles.has(`${sourceId}.png`) ? `/club-icons/${sourceId}.png` : null;
}

export type League = { id: number; slug: string; name: string };
export type Team = { id: number; name: string; logo: string | null };

export async function getLeagues(): Promise<League[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("competitions").select("id, slug, name").order("id");
  return data ?? [];
}

// Rows of player_competition_season_stats for some competition seasons: which team played in which season.
// (The stats table is the record of who played where; read in pages of 1000, PostgREST's row cap.)
async function teamSeasons(seasonIds: number[]): Promise<{ team_id: number; competition_season_id: number }[]> {
  if (!seasonIds.length) return [];
  const supabase = await createClient();
  const out: { team_id: number; competition_season_id: number }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase
      .from("player_competition_season_stats")
      .select("team_id, competition_season_id")
      .in("competition_season_id", seasonIds)
      .range(from, from + 999);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

// Teams of a league in its current season.
export async function getLeagueTeams(competitionId: number): Promise<Team[]> {
  const supabase = await createClient();
  const { data: seasons } = await supabase
    .from("competition_seasons")
    .select("id")
    .eq("competition_id", competitionId)
    .eq("is_active", true);
  const rows = await teamSeasons((seasons ?? []).map((s) => s.id as number));
  const ids = [...new Set(rows.map((r) => r.team_id))];
  if (!ids.length) return [];
  const { data: teams } = await supabase.from("teams").select("id, name, source_id").in("id", ids).order("name");
  return (teams ?? []).map((t) => ({ id: t.id, name: t.name, logo: teamLogo(t.source_id) }));
}

// The domestic league a team plays in this season (first one found), for the default tab.
export async function getTeamLeagueId(teamId: number): Promise<number | null> {
  const supabase = await createClient();
  const { data: seasons } = await supabase
    .from("competition_seasons")
    .select("id, competition_id, competitions!inner(competition_type)")
    .eq("is_active", true)
    .eq("competitions.competition_type", "domestic_league");
  const byId = new Map((seasons ?? []).map((s) => [s.id as number, s.competition_id as number]));
  const { data } = await supabase
    .from("player_competition_season_stats")
    .select("competition_season_id")
    .eq("team_id", teamId)
    .in("competition_season_id", [...byId.keys()])
    .limit(1);
  const season = data?.[0]?.competition_season_id as number | undefined;
  return season !== undefined ? (byId.get(season) ?? null) : null;
}

export async function getTeam(teamId: number): Promise<Team | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("teams").select("id, name, source_id").eq("id", teamId).maybeSingle();
  return data ? { id: data.id, name: data.name, logo: teamLogo(data.source_id) } : null;
}

export type MatchCard = {
  uploadId: number;
  date: string;
  status: string;
  home: Team;
  away: Team;
  homeGoals: number;
  awayGoals: number;
};

type MatchRow = {
  upload_id: number;
  match_date: string;
  status: string;
  home_goals: number;
  away_goals: number;
  home: { id: number; name: string; source_id: number | null } | null;
  away: { id: number; name: string; source_id: number | null } | null;
};

const MATCH_SELECT =
  "upload_id, match_date, status, home_goals, away_goals, home:teams!home_team(id, name, source_id), away:teams!away_team(id, name, source_id)";

function toCard(m: MatchRow): MatchCard {
  const t = (x: MatchRow["home"]): Team => ({ id: x?.id ?? 0, name: x?.name ?? "?", logo: teamLogo(x?.source_id) });
  return {
    uploadId: m.upload_id,
    date: m.match_date,
    status: m.status,
    home: t(m.home),
    away: t(m.away),
    homeGoals: m.home_goals,
    awayGoals: m.away_goals,
  };
}

// The club's matches that involve this team (row rules keep it to the club).
export async function getMatchesWithTeam(teamId: number, onlyReady = false): Promise<MatchCard[]> {
  const supabase = await createClient();
  let q = supabase
    .from("uploaded_matches")
    .select(MATCH_SELECT)
    .or(`home_team.eq.${teamId},away_team.eq.${teamId}`)
    .order("match_date", { ascending: false });
  if (onlyReady) q = q.eq("status", "ready");
  const { data } = await q.returns<MatchRow[]>();
  return (data ?? []).map(toCard);
}

// Every match the club uploaded, newest upload first (row rules keep it to the club).
export async function getClubMatches(): Promise<MatchCard[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("uploaded_matches")
    .select(MATCH_SELECT)
    .order("uploaded_at", { ascending: false })
    .returns<MatchRow[]>();
  return (data ?? []).map(toCard);
}

// Every team, for picking the two teams of an upload.
export async function getAllTeams(): Promise<{ id: number; name: string }[]> {
  const supabase = await createClient();
  const out: { id: number; name: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("teams").select("id, name").order("name").range(from, from + 999);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

export async function getMatch(uploadId: number): Promise<MatchCard | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("uploaded_matches").select(MATCH_SELECT).eq("upload_id", uploadId).maybeSingle<MatchRow>();
  return data ? toCard(data) : null;
}

export type ReportCard = {
  reportId: number;
  aboutTeamId: number;
  createdAt: string;
  status: "writing" | "ready" | "failed";
  fileAddress: string | null;
  matches: MatchCard[];
};

type ReportRow = {
  report_id: number;
  about_team_id: number;
  created_at: string;
  status: ReportCard["status"];
  file_address: string | null;
  report_matches: { uploaded_matches: MatchRow | null }[];
};

const REPORT_SELECT = `report_id, about_team_id, created_at, status, file_address, report_matches(uploaded_matches(${MATCH_SELECT}))`;

function toReport(r: ReportRow): ReportCard {
  return {
    reportId: r.report_id,
    aboutTeamId: r.about_team_id,
    createdAt: r.created_at,
    status: r.status,
    fileAddress: r.file_address,
    matches: r.report_matches
      .map((rm) => rm.uploaded_matches)
      .filter((m): m is MatchRow => m !== null)
      .map(toCard)
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

// The club's reports about a team, newest first.
export async function getReportsAbout(teamId: number): Promise<ReportCard[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select(REPORT_SELECT)
    .eq("about_team_id", teamId)
    .order("created_at", { ascending: false })
    .returns<ReportRow[]>();
  return (data ?? []).map(toReport);
}

export async function getReport(reportId: number): Promise<ReportCard | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("reports").select(REPORT_SELECT).eq("report_id", reportId).maybeSingle<ReportRow>();
  return data ? toReport(data) : null;
}
