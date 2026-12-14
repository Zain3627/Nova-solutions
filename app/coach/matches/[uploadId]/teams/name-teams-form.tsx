"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { nameTeamsAction } from "./actions";

type Team = { id: number; name: string };

export function NameTeamsForm({ uploadId, home, away }: { uploadId: number; home: Team; away: Team }) {
  const [state, action, pending] = useActionState(nameTeamsAction, undefined);
  const [team0, setTeam0] = useState<Team | null>(null);
  const team1 = team0 ? (team0.id === home.id ? away : home) : null;

  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground">
      <input type="hidden" name="upload_id" value={uploadId} />
      <input type="hidden" name="team0" value={team0?.id ?? ""} />
      <input type="hidden" name="team1" value={team1?.id ?? ""} />
      <fieldset className="flex flex-col gap-3">
        <legend className="pb-2 font-semibold">Team 0 (red boxes) is</legend>
        {[home, away].map((t) => (
          <label key={t.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-lg">
            <input type="radio" name="pick" checked={team0?.id === t.id} onChange={() => setTeam0(t)} className="size-5" />
            {t.name}
          </label>
        ))}
      </fieldset>
      {team1 && <p className="text-muted-foreground">So team 1 (blue boxes) is {team1.name}.</p>}
      <div>
        <Button type="submit" disabled={!team0 || pending}>
          {pending ? "Saving…" : "Save team names"}
        </Button>
      </div>
      {state?.error && (
        <p role="alert" className="font-semibold text-[#c8102e]">
          {state.error}
        </p>
      )}
    </form>
  );
}
