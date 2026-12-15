"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CoachSays, type CoachPose } from "@/components/coach/coach";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StarBadge } from "@/components/ui/star-badge";
import { Ball } from "@/components/football";

// Upload box (Captain Maged look). The coach names both teams, the date and the
// final score, then the video goes straight from the browser to the Nova API
// (NOVA-TACTICAL-ANALYSIS/api.py): first the match row (POST /uploads), then the
// file (PUT /uploads/<id>/video) with a progress bar. The API checks the login
// token and the monthly limit; the match then shows in Match projects.

const API = process.env.NEXT_PUBLIC_NOVA_API_URL ?? "http://localhost:8000";

type Team = { id: number; name: string };
type Props = {
  clubTeam: Team | null;
  teams: Team[];
  left: number | null;
  perMonth: number | null;
  planName: string | null;
};

function sendFile(url: string, token: string, file: File, onProgress: (p: number) => void): Promise<{ ok: boolean; detail: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let detail = "";
      try {
        detail = JSON.parse(xhr.responseText).detail ?? "";
      } catch {
        // not JSON
      }
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, detail });
    };
    xhr.onerror = () => resolve({ ok: false, detail: "The upload stopped. Check the connection and try again." });
    xhr.send(file);
  });
}

export function UploadPanel({ clubTeam, teams, left, perMonth, planName }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [home, setHome] = useState(clubTeam?.name ?? "");
  const [away, setAway] = useState("");
  const [date, setDate] = useState("");
  const [homeGoals, setHomeGoals] = useState("");
  const [awayGoals, setAwayGoals] = useState("");
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  const byName = new Map(teams.map((t) => [t.name.toLowerCase(), t.id]));
  const homeId = byName.get(home.trim().toLowerCase());
  const awayId = byName.get(away.trim().toLowerCase());
  const noneLeft = left === 0;
  const busy = progress !== null;
  const ready = homeId && awayId && homeId !== awayId && date && homeGoals !== "" && awayGoals !== "" && fileName;

  // What the coach mascot does and says next to the form.
  const [pose, line]: [CoachPose, string] = busy
    ? ["laptop", "Uploading your match. Keep this page open."]
    : noneLeft
      ? ["stop", "That's all your uploads for this month."]
      : error
        ? ["encourage", "That didn't work. Check the message and try again."]
        : ready
          ? ["thumbs-up", "All set. Press Upload match."]
          : ["explain", "Tell me who played and the score, then choose the video."];

  async function submit(e: FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!ready || !file) return;
    setError("");
    const {
      data: { session },
    } = await createClient().auth.getSession();
    if (!session) {
      setError("Please sign in again.");
      return;
    }
    let uploadId: number;
    try {
      const res = await fetch(`${API}/uploads`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          home_team: homeId,
          away_team: awayId,
          match_date: date,
          home_goals: Number(homeGoals),
          away_goals: Number(awayGoals),
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(typeof body.detail === "string" ? body.detail : "Could not start the upload. Try again.");
        return;
      }
      uploadId = body.upload_id;
    } catch {
      setError("Nova is not reachable right now. Try again later.");
      return;
    }
    setProgress(0);
    const sent = await sendFile(`${API}/uploads/${uploadId}/video`, session.access_token, file, setProgress);
    if (!sent.ok) {
      setProgress(null);
      setError(sent.detail || "The upload failed. Try again.");
      return;
    }
    router.push("/coach/tactical-analysis/projects?uploaded=1");
  }

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-3xl border-4 border-dashed border-primary bg-card p-6 text-card-foreground sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto]">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <span className="text-sm font-semibold text-muted-foreground">New match project</span>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl italic font-black">Upload match footage</h2>
          {left !== null && (
            <div className="flex items-center gap-2 rounded-full border-[3px] border-edge bg-background py-1 pl-2 pr-4">
              <StarBadge value={left} label="uploads left this month" size={48} />
              <span className="text-sm font-semibold">uploads left this month</span>
            </div>
          )}
        </div>
        <p className="text-muted-foreground">Name both teams, the date and the final score, then choose the video of the full match.</p>

        <datalist id="upload-teams">
          {teams.map((t) => (
            <option key={t.id} value={t.name} />
          ))}
        </datalist>
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Home team
            <Input id="upload-home" list="upload-teams" value={home} onChange={(e) => setHome(e.target.value)} placeholder="e.g. Al Ahly FC" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Away team
            <Input id="upload-away" list="upload-teams" value={away} onChange={(e) => setAway(e.target.value)} placeholder="e.g. Zamalek SC" />
          </label>
        </div>
        {(home && !homeId) || (away && !awayId) ? (
          <p className="text-sm text-muted-foreground">Pick each team from the list.</p>
        ) : homeId && homeId === awayId ? (
          <p className="text-sm text-muted-foreground">The two teams must be different.</p>
        ) : null}

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Match date
            <Input id="upload-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Home goals
            <Input id="upload-home-goals" type="number" min={0} max={30} inputMode="numeric" value={homeGoals} onChange={(e) => setHomeGoals(e.target.value)} className="w-24 text-center font-display text-2xl italic font-black" />
          </label>
          <span aria-hidden className="pb-2 font-display text-2xl italic font-black">–</span>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Away goals
            <Input id="upload-away-goals" type="number" min={0} max={30} inputMode="numeric" value={awayGoals} onChange={(e) => setAwayGoals(e.target.value)} className="w-24 text-center font-display text-2xl italic font-black" />
          </label>
        </div>

        <input
          id="upload-file"
          ref={fileRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
        />
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button type="button" onClick={() => fileRef.current?.click()} disabled={busy || noneLeft}>
            {fileName ? "Change video" : "Choose video"}
          </Button>
          <Button type="submit" disabled={busy || noneLeft || !ready}>
            Upload match
          </Button>
          <small className="text-sm text-muted-foreground">{fileName || "MP4 or MOV · 1080p recommended"}</small>
        </div>

        {busy && (
          <div role="status" className="flex max-w-xl flex-col gap-1">
            <div className="relative my-2 h-4 rounded-full border-2 border-edge bg-white">
              <div className="nova-grass h-full rounded-full" style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
              <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${Math.round((progress ?? 0) * 100)}%` }}>
                <Ball className="size-7" />
              </span>
            </div>
            <span className="text-sm font-semibold">Uploading… {Math.round((progress ?? 0) * 100)}%</span>
          </div>
        )}
        {error && (
          <p role="alert" className="font-semibold text-[#c8102e]">
            {error}
          </p>
        )}
        {noneLeft && planName && perMonth && (
          <p role="status" className="font-semibold text-primary">
            Your {planName} plan allows {perMonth} matches a month. You have used all {perMonth} this month.
          </p>
        )}
      </form>
      <CoachSays pose={pose} layout="column" height={300}>
        {line}
      </CoachSays>
    </section>
  );
}
