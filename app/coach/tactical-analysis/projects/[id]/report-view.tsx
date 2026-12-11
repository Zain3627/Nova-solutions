"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getProject, type TacticalProject } from "@/lib/tactical-projects";
import { PageHeader } from "@/components/ui/back-link";
import { Momentum } from "@/components/ui/momentum";
import { StatusPill } from "@/components/ui/status-pill";
import { TeamBadge } from "@/components/ui/team-badge";
import { teamKey } from "@/lib/team-names";

// Match report, repainted in the Captain Maged look (Dec 2026).
// Report pages stay calm (Website.pdf decision 13): no stamps or tilt here.
// NOTE: the formation, summary and events below are the teammates' sample
// content until real results come from Nova's analysis.

const TABS = ["Formation", "Heatmap", "Events", "Full report"] as const;
type Tab = (typeof TABS)[number];
type Club = { name: string; logo: string | null };

const FORMATION_DOTS = [
  { x: 20, y: 50, team: "home" as const },
  { x: 35, y: 25, team: "home" as const },
  { x: 35, y: 75, team: "home" as const },
  { x: 50, y: 40, team: "home" as const },
  { x: 50, y: 60, team: "home" as const },
  { x: 65, y: 30, team: "away" as const },
  { x: 65, y: 70, team: "away" as const },
  { x: 80, y: 20, team: "away" as const },
  { x: 80, y: 50, team: "away" as const },
  { x: 80, y: 80, team: "away" as const },
];

function summaryFor(home: string, away: string) {
  return [
    `${home} lined up in a 4-3-3, shifting into a back three in possession to overload the left half-space.`,
    `${away} sat in a mid-block and conceded the most space down their right channel — the source of 3 of the match's clearest chances.`,
    "Pressing triggers were strongest after sideways passes inside the opposition half, winning the ball back within 6 seconds on 4 occasions.",
    "Transition moments after regaining possession in the middle third were the highest-value attacking phase of the match.",
  ];
}

function eventsFor(home: string, away: string) {
  return [
    { minute: "12'", team: home, label: "Shot on target — saved" },
    { minute: "34'", team: away, label: "Yellow card" },
    { minute: "41'", team: home, label: "Goal" },
    { minute: "58'", team: away, label: "Substitution" },
    { minute: "73'", team: home, label: "Goal" },
    { minute: "85'", team: away, label: "Shot on target — saved" },
  ];
}

const panel = "rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground";

export function ReportView({ logos, myClub }: { logos: Record<string, string>; myClub: Club }) {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<TacticalProject | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("Formation");

  useEffect(() => {
    setProject(getProject(params.id) ?? null);
  }, [params.id]);

  function team(name: string): Club {
    if (name === "Your club") return myClub;
    return { name, logo: logos[teamKey(name)] ?? null };
  }

  const wrap = "mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8";
  const back = { back: "/coach/tactical-analysis/projects", backLabel: "Back to match projects", kicker: "Match lab" };

  if (project === undefined) return null;

  if (project === null) {
    return (
      <div className={wrap}>
        <PageHeader {...back} title="Match report" />
        <p className={`${panel} text-center text-muted-foreground`}>Project not found.</p>
      </div>
    );
  }

  const home = team(project.homeTeam);
  const away = team(project.awayTeam);

  if (project.status !== "ready") {
    return (
      <div className={wrap}>
        <PageHeader {...back} title={`${home.name} vs ${away.name}`} />
        <div className={`${panel} flex flex-col items-start gap-3`}>
          <StatusPill status="analysing" />
          <h2 className="font-display text-3xl italic font-black">Still analysing…</h2>
          <p className="text-muted-foreground">
            This match is being analysed. The report will appear here automatically once it&apos;s ready.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={wrap}>
      <PageHeader {...back} title="Match report" />

      <section className="flex flex-col items-center gap-5 rounded-3xl border-4 border-edge bg-white p-6 text-[#202d4d] shadow-[0_8px_0_var(--edge)] sm:p-8">
        <div className="flex w-full items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col items-center gap-2">
            <TeamBadge name={home.name} code={home.name.slice(0, 3).toUpperCase()} logoUrl={home.logo} size={80} />
            <span className="mt-2 text-center font-semibold">{home.name}</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            {project.homeGoals !== undefined && project.awayGoals !== undefined ? (
              <span className="font-display text-5xl italic font-black leading-none">
                {project.homeGoals} – {project.awayGoals}
              </span>
            ) : (
              <span className="font-display text-4xl italic font-black">vs</span>
            )}
            <span className="text-sm text-[#44506e]">{project.date}</span>
            <StatusPill status="ready" />
          </div>
          <div className="flex min-w-0 flex-col items-center gap-2">
            <TeamBadge name={away.name} code={away.name.slice(0, 3).toUpperCase()} logoUrl={away.logo} size={80} />
            <span className="mt-2 text-center font-semibold">{away.name}</span>
          </div>
        </div>
        {project.momentum && (
          <div className="w-full max-w-2xl">
            <Momentum values={project.momentum} homeName={home.name} awayName={away.name} />
          </div>
        )}
      </section>

      <div role="tablist" aria-label="Report sections" className="flex flex-wrap gap-3">
        {TABS.map((t) => {
          const on = tab === t;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t)}
              className={[
                "min-h-11 cursor-pointer rounded-full border-[3px] border-edge px-5 font-semibold transition-[translate,box-shadow] duration-100",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                on ? "translate-y-1 bg-primary text-white shadow-[0_1px_0_var(--edge)]" : "bg-card text-card-foreground shadow-[0_5px_0_var(--edge)]",
              ].join(" ")}
            >
              {t}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="flex flex-col gap-6">
        {tab === "Formation" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className={`${panel} flex flex-col gap-4`}>
              <h2 className="font-display text-2xl italic font-black">Formation map</h2>
              <div className="relative aspect-[105/68] w-full overflow-hidden rounded-2xl border-4 border-edge bg-[#2f8f3c]">
                <span aria-hidden className="absolute inset-y-0 left-1/2 border-l-2 border-white/60" />
                <span aria-hidden className="absolute left-1/2 top-1/2 size-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60" />
                <span aria-hidden className="absolute inset-y-[22%] left-0 w-[16%] border-y-2 border-r-2 border-white/60" />
                <span aria-hidden className="absolute inset-y-[22%] right-0 w-[16%] border-y-2 border-l-2 border-white/60" />
                {FORMATION_DOTS.map((dot, i) => (
                  <span
                    key={i}
                    className={`absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-edge text-sm font-bold text-white ${dot.team === "home" ? "bg-primary" : "bg-analysing"}`}
                    style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
              <p className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span><span aria-hidden className="mr-1 inline-block size-3 rounded-full bg-primary" />{home.name}</span>
                <span><span aria-hidden className="mr-1 inline-block size-3 rounded-full bg-analysing" />{away.name}</span>
              </p>
            </section>
            <Summary home={home.name} away={away.name} />
          </div>
        )}

        {tab === "Heatmap" && (
          <p className={`${panel} text-muted-foreground`}>
            Player heatmaps are on the roadmap — pending the video pipeline&apos;s positional tracking output.
          </p>
        )}

        {tab === "Events" && (
          <section className={`${panel} flex flex-col gap-4`}>
            <h2 className="font-display text-2xl italic font-black">Event timeline</h2>
            <ol className="flex flex-col">
              {eventsFor(home.name, away.name).map((e, i) => (
                <li key={i} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3 border-b-2 border-edge/40 py-3 last:border-b-0 sm:grid-cols-[4rem_12rem_minmax(0,1fr)]">
                  <span className="font-display text-xl italic font-black text-primary">{e.minute}</span>
                  <span className="font-semibold">{e.team}</span>
                  <span className="col-start-2 text-muted-foreground sm:col-start-auto">{e.label}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {tab === "Full report" && <Summary home={home.name} away={away.name} />}

        <p className="text-sm text-muted-foreground">Sample report content, until Nova&apos;s real analysis is connected.</p>
      </div>
    </div>
  );
}

function Summary({ home, away }: { home: string; away: string }) {
  return (
    <section className={`${panel} flex flex-col gap-4`}>
      <h2 className="font-display text-2xl italic font-black">AI summary</h2>
      <ul className="flex list-disc flex-col gap-3 pl-5 marker:text-primary">
        {summaryFor(home, away).map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
