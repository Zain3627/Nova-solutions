"use server";

import { redirect } from "next/navigation";
import { getCoach } from "@/lib/coach";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type NewReportState = { error?: string } | undefined;

// Opponents, step 3 (Website.pdf decision 61): save a new report about a
// team with the matches the coach ticked. The report starts as "writing";
// the LLM part (Abdullah and Farida) will fill it in later.
export async function createReportAction(_prev: NewReportState, formData: FormData): Promise<NewReportState> {
  const coach = await getCoach();
  if (!coach) return { error: "Please sign in again." };

  const teamId = Number(formData.get("team_id"));
  const picked = formData.getAll("upload_id").map(Number).filter(Number.isFinite);
  if (!Number.isFinite(teamId)) return { error: "Unknown team." };
  if (picked.length === 0) return { error: "Tick at least one match." };

  // Check with the coach's own rights: only their club's Ready matches
  // that involve this team pass.
  const supabase = await createClient();
  const { data: ok } = await supabase
    .from("uploaded_matches")
    .select("upload_id")
    .in("upload_id", picked)
    .eq("club_id", coach.club.clubId)
    .eq("status", "ready")
    .or(`home_team.eq.${teamId},away_team.eq.${teamId}`);
  if (!ok || ok.length !== picked.length) return { error: "Some of those matches can't be used. Refresh and try again." };

  // Only Nova's server writes (decision 37).
  const admin = createAdminClient();
  const { data: report, error } = await admin
    .from("reports")
    .insert({ club_id: coach.club.clubId, about_team_id: teamId, created_by: coach.coachId })
    .select("report_id")
    .single();
  if (error || !report) return { error: "Could not save the report. Try again." };

  const { error: linkError } = await admin
    .from("report_matches")
    .insert(picked.map((upload_id) => ({ report_id: report.report_id, upload_id })));
  if (linkError) {
    await admin.from("reports").delete().eq("report_id", report.report_id);
    return { error: "Could not save the report. Try again." };
  }

  redirect(`/coach/opponents/${teamId}`);
}
