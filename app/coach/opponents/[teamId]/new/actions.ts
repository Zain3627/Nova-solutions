"use server";

import { redirect } from "next/navigation";
import { getCoach } from "@/lib/coach";
import { apiMessage, novaFetch } from "@/lib/nova-api";

export type NewReportState = { error?: string } | undefined;

// Opponents, step 3 (Website.pdf decision 61): save a new report about a
// team with the matches the coach ticked. The report starts as "writing";
// a Nova worker writes it (report.run) and marks it ready.
export async function createReportAction(_prev: NewReportState, formData: FormData): Promise<NewReportState> {
  const coach = await getCoach();
  if (!coach) return { error: "Please sign in again." };

  const teamId = Number(formData.get("team_id"));
  const picked = formData.getAll("upload_id").map(Number).filter(Number.isFinite);
  if (!Number.isFinite(teamId)) return { error: "Unknown team." };
  if (picked.length === 0) return { error: "Tick at least one match." };

  // The Nova API checks the matches (the club's Ready matches with this team),
  // saves the report and starts writing it (only Nova's server changes tables).
  let res: Response;
  try {
    res = await novaFetch("/reports", { method: "POST", body: JSON.stringify({ team_id: teamId, upload_ids: picked }) });
  } catch {
    return { error: "Nova is not reachable right now. Try again later." };
  }
  if (!res.ok) return { error: await apiMessage(res) };

  redirect(`/coach/opponents/${teamId}`);
}
