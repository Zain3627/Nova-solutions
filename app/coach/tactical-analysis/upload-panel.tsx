"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { addProject } from "@/lib/tactical-projects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StarBadge } from "@/components/ui/star-badge";

// Upload box, repainted in the Captain Maged look (Dec 2026).
// NOTE: still the teammates' pretend upload (saves to this browser only);
// the real upload to S3 comes later.

type Props = { clubName: string; left: number | null; perMonth: number | null; planName: string | null };

export function UploadPanel({ clubName, left, perMonth, planName }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [opponent, setOpponent] = useState("");
  // Final score is required for every upload (Database.pdf decision 39).
  const [myGoals, setMyGoals] = useState("");
  const [theirGoals, setTheirGoals] = useState("");
  const scoreDone = myGoals !== "" && theirGoals !== "";

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    addProject({
      homeTeam: "Your club",
      awayTeam: opponent.trim() || "Opponent",
      fileName: file.name,
      homeGoals: Number(myGoals),
      awayGoals: Number(theirGoals),
    });
    router.push("/coach/tactical-analysis/projects");
  }

  const noneLeft = left === 0;

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-3xl border-4 border-dashed border-primary bg-card p-6 text-card-foreground sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="flex flex-col gap-4">
        <span className="text-sm font-semibold text-muted-foreground">New match project</span>
        <h2 className="font-display text-3xl italic font-black">Upload match footage</h2>
        <p className="text-muted-foreground">Choose an MP4 or MOV file of the full match to begin automated processing.</p>
        <div className="flex max-w-sm flex-col gap-2">
          <label htmlFor="upload-opponent" className="text-sm font-semibold">
            Opponent (optional)
          </label>
          <Input
            id="upload-opponent"
            value={opponent}
            onChange={(event) => setOpponent(event.target.value)}
            placeholder="e.g. Zamalek"
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-sm font-semibold">Final score</legend>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm">
              {clubName}
              <Input
                type="number"
                min={0}
                max={30}
                inputMode="numeric"
                value={myGoals}
                onChange={(e) => setMyGoals(e.target.value)}
                className="w-24 text-center font-display text-2xl italic font-black"
              />
            </label>
            <span aria-hidden className="pb-2 font-display text-2xl italic font-black">–</span>
            <label className="flex flex-col gap-1 text-sm">
              {opponent.trim() || "Opponent"}
              <Input
                type="number"
                min={0}
                max={30}
                inputMode="numeric"
                value={theirGoals}
                onChange={(e) => setTheirGoals(e.target.value)}
                className="w-24 text-center font-display text-2xl italic font-black"
              />
            </label>
          </div>
        </fieldset>
        <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button onClick={() => fileInputRef.current?.click()} disabled={noneLeft || !scoreDone}>
            Upload match
          </Button>
          <small className="text-sm text-muted-foreground">
            {scoreDone ? "Maximum file size 8 GB · 1080p recommended" : "Enter the final score first"}
          </small>
        </div>
        {noneLeft && planName && perMonth && (
          <p role="status" className="font-semibold text-primary">
            Your {planName} plan allows {perMonth} matches a month. You have used all {perMonth} this month.
          </p>
        )}
      </div>
      {left !== null && (
        <div className="flex items-center gap-4">
          <StarBadge value={left} label="uploads left this month" size={96} />
          <span className="font-display text-xl italic font-black leading-tight">
            Uploads left
            <br />
            this month
          </span>
        </div>
      )}
    </section>
  );
}
