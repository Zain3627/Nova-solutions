"use server";

import { redirect } from "next/navigation";
import { apiMessage, novaFetch } from "@/lib/nova-api";

export type NameTeamsState = { error?: string } | undefined;

// The coach says which real team is Nova's team 0 (the other is team 1); the
// Nova API saves it and the match becomes Ready.
export async function nameTeamsAction(_prev: NameTeamsState, formData: FormData): Promise<NameTeamsState> {
  const uploadId = Number(formData.get("upload_id"));
  const team0 = Number(formData.get("team0"));
  const team1 = Number(formData.get("team1"));
  if (![uploadId, team0, team1].every(Number.isFinite)) return { error: "Pick which team is team 0." };

  let res: Response;
  try {
    res = await novaFetch(`/uploads/${uploadId}/teams`, {
      method: "POST",
      body: JSON.stringify({ nova_team0: team0, nova_team1: team1 }),
    });
  } catch {
    return { error: "Nova is not reachable right now. Try again later." };
  }
  if (!res.ok) return { error: await apiMessage(res) };
  redirect("/coach/tactical-analysis/projects");
}
