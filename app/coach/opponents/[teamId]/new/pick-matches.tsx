"use client";

import { useActionState, useState } from "react";
import { MatchMini } from "@/components/match-mini";
import { Button } from "@/components/ui/button";
import type { MatchCard } from "@/lib/opponents";
import { createReportAction } from "./actions";

export function PickMatches({ teamId, teamName, matches }: { teamId: number; teamName: string; matches: MatchCard[] }) {
  const [state, formAction, pending] = useActionState(createReportAction, undefined);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  if (matches.length === 0) {
    return (
      <p className="rounded-3xl border-4 border-dashed border-edge bg-card p-10 text-center text-muted-foreground">
        No Ready matches with {teamName} yet. Upload one in Tactical analysis first.
      </p>
    );
  }

  function toggle(id: number) {
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="team_id" value={teamId} />
      <fieldset className="flex flex-col gap-4">
        <legend className="pb-4 text-lg">
          Tick the matches with {teamName} that this report should use.
        </legend>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {matches.map((m) => {
            const on = picked.has(m.uploadId);
            return (
              <label
                key={m.uploadId}
                className={`relative block cursor-pointer rounded-2xl p-1 outline-offset-4 has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-ring ${on ? "bg-primary" : ""}`}
              >
                <input
                  type="checkbox"
                  name="upload_id"
                  value={m.uploadId}
                  checked={on}
                  onChange={() => toggle(m.uploadId)}
                  className="peer absolute right-4 top-4 z-10 size-6 cursor-pointer accent-[var(--primary)]"
                />
                <MatchMini m={m} link={false} />
              </label>
            );
          })}
        </div>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-xl border-[3px] border-[#c8102e] bg-[#fde8eb] px-4 py-3 font-semibold text-[#9b0c23]">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending || picked.size === 0}>
          {pending ? "Saving…" : "Write report"}
        </Button>
        <span className="text-muted-foreground">
          {picked.size === 0 ? "No matches ticked yet" : `${picked.size} match${picked.size === 1 ? "" : "es"} ticked`}
        </span>
      </div>
    </form>
  );
}
