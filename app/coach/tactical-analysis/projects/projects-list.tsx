"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  getProjects,
  type ProjectStatus,
  type TacticalProject,
} from "@/lib/tactical-projects";
import { PageHeader } from "@/components/ui/back-link";
import { ReadyStamp } from "@/components/ui/ready-stamp";
import { Ribbon } from "@/components/ui/ribbon";
import { Momentum } from "@/components/ui/momentum";
import { Scoreboard } from "@/components/ui/scoreboard";
import { TiltCard } from "@/components/ui/tilt-card";
import { StatusPill, type MatchStatus } from "@/components/ui/status-pill";
import { TeamBadge } from "@/components/ui/team-badge";
import { teamKey } from "@/lib/team-names";

// Match projects list, repainted in the Captain Maged look (Dec 2026).
// NOTE: still the teammates' pretend projects (this browser only).

const FILTERS: { label: string; value: ProjectStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Analysing", value: "processing" },
  { label: "Ready", value: "ready" },
  { label: "Failed", value: "failed" },
];

const PILL: Record<ProjectStatus, MatchStatus> = {
  processing: "analysing",
  ready: "ready",
  failed: "failed",
};

type Club = { name: string; logo: string | null };

export function ProjectsList({
  logos,
  myClub,
}: {
  logos: Record<string, string>;
  myClub: Club;
}) {
  // "Your club" in the pretend projects = the coach's own club.
  function team(name: string): Club {
    if (name === "Your club") return myClub;
    return { name, logo: logos[teamKey(name)] ?? null };
  }

  const [projects, setProjects] = useState<TacticalProject[]>([]);
  const [filter, setFilter] = useState<ProjectStatus | "all">("all");
  // Projects that turned Ready while this page was open get the "Ready!" stamp.
  const [justReady, setJustReady] = useState<Set<string>>(new Set());
  const seen = useRef<Map<string, ProjectStatus>>(new Map());

  useEffect(() => {
    function refresh() {
      const next = getProjects();
      const flipped = next.filter(
        (p) => p.status === "ready" && seen.current.get(p.id) === "processing",
      );
      if (flipped.length)
        setJustReady((s) => new Set([...s, ...flipped.map((p) => p.id)]));
      seen.current = new Map(next.map((p) => [p.id, p.status]));
      setProjects(next);
    }
    refresh();
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, []);

  const visible =
    filter === "all" ? projects : projects.filter((p) => p.status === filter);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        back="/coach/tactical-analysis"
        backLabel="Back to tactical analysis"
        kicker="Match lab"
        title="Match projects"
      />

      <div role="group" aria-label="Show" className="flex flex-wrap gap-3">
        {FILTERS.map((f) => {
          const on = filter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(f.value)}
              className={[
                "min-h-11 cursor-pointer rounded-full border-[3px] border-edge px-5 font-semibold transition-[translate,box-shadow] duration-100",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
                on
                  ? "translate-y-1 bg-primary text-white shadow-[0_1px_0_var(--edge)]"
                  : "bg-card text-card-foreground shadow-[0_5px_0_var(--edge)]",
              ].join(" ")}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-3xl border-4 border-dashed border-edge bg-card p-10 text-center text-muted-foreground">
          No projects in this view yet.
        </p>
      ) : (
        <ul className="grid gap-x-8 gap-y-12 pt-4 md:grid-cols-2">
          {visible.map((project) => {
            const home = team(project.homeTeam);
            const away = team(project.awayTeam);
            const hasScore =
              project.homeGoals !== undefined &&
              project.awayGoals !== undefined;
            const card = (
              <TiltCard>
                <ReadyStamp show={justReady.has(project.id)}>
                  <Ribbon>
                    {home.name} vs {away.name}
                  </Ribbon>
                  <div className="-mt-3 flex flex-col items-center gap-3 rounded-2xl border-4 border-edge bg-white px-5 pb-5 pt-8 text-center text-[#202d4d] shadow-[0_7px_0_var(--edge)]">
                    <div className="flex w-full items-center justify-between gap-3">
                      <TeamBadge
                        name={home.name}
                        code={home.name.slice(0, 3).toUpperCase()}
                        logoUrl={home.logo}
                        size={68}
                      />
                      {hasScore ? (
                        <span className="flex flex-col items-center gap-1">
                          <Scoreboard
                            home={project.homeGoals!}
                            away={project.awayGoals!}
                          />
                          <span className="pt-1 text-xs font-semibold text-[#44506e]">
                            Full time
                          </span>
                        </span>
                      ) : (
                        <span className="font-display text-3xl italic font-black">
                          vs
                        </span>
                      )}
                      <TeamBadge
                        name={away.name}
                        code={away.name.slice(0, 3).toUpperCase()}
                        logoUrl={away.logo}
                        size={68}
                      />
                    </div>
                    {project.momentum && (
                      <Momentum
                        values={project.momentum}
                        homeName={home.name}
                        awayName={away.name}
                      />
                    )}
                    <span className="text-sm text-[#44506e]">
                      {project.date}
                      {project.fileName ? ` · ${project.fileName}` : ""}
                    </span>
                    <StatusPill status={PILL[project.status]} />
                    {project.status === "ready" && (
                      <span className="font-semibold text-[#b8431c]">
                        Open report <span aria-hidden>→</span>
                      </span>
                    )}
                  </div>
                </ReadyStamp>
              </TiltCard>
            );
            return (
              <li key={project.id} className="min-w-0 px-2">
                {project.status === "ready" ? (
                  <Link
                    href={`/coach/tactical-analysis/projects/${project.id}`}
                    className="block rounded-2xl no-underline transition-[translate] duration-100 hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
                  >
                    {card}
                  </Link>
                ) : (
                  card
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        Demo projects (sample scores and momentum), saved in this
        browser only, until real uploads are connected.
      </p>
    </div>
  );
}
