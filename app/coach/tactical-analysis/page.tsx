import Link from "next/link";
import { PageHeader } from "@/components/ui/back-link";
import { redirect } from "next/navigation";
import { getCoach } from "@/lib/coach";
import { getUploadAllowance } from "@/lib/uploads";
import { getAllTeams } from "@/lib/opponents";
import { UploadPanel } from "./upload-panel";

// Tactical analysis page, repainted in the Captain Maged look (Dec 2026).

const steps = [
  { title: "Track", text: "Detect players and follow movement throughout every phase." },
  { title: "Map", text: "Transform broadcast angles into a consistent top-down pitch view." },
  { title: "Interpret", text: "Identify formations, compactness, overloads and dangerous space." },
  { title: "Report", text: "Receive a coaching brief with clips and supporting evidence." },
];

export default async function TacticalAnalysisPage() {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const [allowance, teams] = await Promise.all([getUploadAllowance(coach.club.clubId), getAllTeams()]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-8">
      <PageHeader back="/coach" backLabel="Back to overview" kicker="Match lab" title="Tactical analysis" />

      <section className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-10">
        <h2 className="font-display text-4xl italic font-black leading-[1.05] sm:text-5xl">
          See the shape.
          <br />
          Control the game.
        </h2>
        <p className="max-w-xl text-lg text-muted-foreground">
          Turn full-match footage into formation maps, spatial patterns, and decision-ready coaching reports.
        </p>
      </section>

      <UploadPanel
        clubTeam={coach.club.teamId !== null ? { id: coach.club.teamId, name: coach.club.teamName } : null}
        teams={teams}
        left={allowance?.left ?? null}
        perMonth={allowance?.perMonth ?? null}
        planName={allowance?.planName ?? null}
      />

      <section className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl italic font-black">Match projects</h2>
        <Link href="/coach/tactical-analysis/projects" className="font-semibold text-primary underline-offset-2 hover:underline">
          View all projects <span aria-hidden>→</span>
        </Link>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="font-display text-3xl italic font-black">From video to game plan</h2>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="flex flex-col gap-2 rounded-2xl border-4 border-edge bg-card p-5 text-card-foreground shadow-[0_6px_0_var(--edge)]"
            >
              <span className="grid size-10 place-items-center rounded-full border-[3px] border-edge bg-analysing font-display text-lg italic font-black text-white">
                {i + 1}
              </span>
              <h3 className="font-display text-2xl italic font-black">{s.title}</h3>
              <p className="text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
