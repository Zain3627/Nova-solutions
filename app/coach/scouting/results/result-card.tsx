"use client";

import Link from "next/link";
import { useState } from "react";
import { TEAM_STYLES } from "@/lib/scouting/catalogue";
import { euro, initials } from "@/lib/scouting/format";
import type { PlayerRecord, View } from "@/lib/scouting/types";

// A result as a player card. The front shows the match score and one bar per chosen trait;
// flipping it shows the scouting report (strengths, weak points, risks, team context).
// Only the visible face is rendered, so a card is as tall as its own content: the short front
// by default, and only the flipped card grows. The flip is a one-off CSS animation (no hover effects).

export function scoreColour(score: number): string {
  if (score >= 90) return "bg-ready";
  if (score >= 75) return "bg-analysing";
  return "bg-primary";
}

function TraitBar({ label, valueText, pct, view }: { label: string; valueText: string; pct: number; view: View }) {
  const v = Math.max(0, Math.min(100, pct));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="truncate font-semibold">{label}</span>
        <span className="shrink-0 font-bold">{valueText}</span>
      </div>
      <div
        role="meter"
        aria-label={`${label}: better than ${Math.trunc(v)}% ${view === "own" ? "of his league" : "of all players"}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.trunc(v)}
        className="h-4 overflow-hidden rounded-full border-[3px] border-edge bg-[#e3e8f2]"
      >
        <div className={`h-full rounded-full ${v >= 75 ? "bg-ready" : v >= 50 ? "bg-analysing" : "bg-primary"}`} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

function ReportList({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <h4 className="flex items-center gap-2 font-display text-lg italic font-black">
        <span aria-hidden className={`size-3 rounded-full border-2 border-edge ${tone}`} />
        {title}
      </h4>
      <ul className="flex flex-col gap-1 text-sm leading-snug">
        {items.map((item) => (
          <li key={item} className="rounded-lg bg-[#f2f4f8] px-2.5 py-1.5">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

// How his team plays, then any notes on traits his team's style may push up or down.
function TeamContext({ player }: { player: PlayerRecord }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="flex items-center gap-2 font-display text-lg italic font-black">
        <span aria-hidden className="size-3 rounded-full border-2 border-edge bg-analysing" />
        Team context: {player.team_name}
      </h4>
      <p className="rounded-lg bg-[#e8f1fa] px-2.5 py-1.5 text-sm leading-snug">
        How his team plays compared with the other teams in {player.info.competition_name}: each bar is a
        rank from 0 (lowest in the league) to 100 (highest). A team at either extreme can push a
        player&apos;s numbers up or down, so a strong trait may come partly from the system.
      </p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-semibold">
        {TEAM_STYLES.map((style) => {
          const value = player.team_style[style.label] ?? null;
          return (
            <div key={style.key} className="flex flex-col gap-0.5">
              <dt className="flex justify-between">
                {style.label}
                <b>{value ?? "–"}</b>
              </dt>
              <dd className="flex flex-col gap-0.5">
                <span className="h-2 overflow-hidden rounded-full border border-edge bg-[#e3e8f2]">
                  <span className="block h-full bg-analysing" style={{ width: `${value ?? 0}%` }} />
                </span>
                <span className="font-normal text-[#44506e]">{style.meaning}</span>
              </dd>
            </div>
          );
        })}
      </dl>
      {player.team_notes.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm leading-snug">
          {player.team_notes.map((note) => (
            <li key={note} className="rounded-lg bg-[#f2f4f8] px-2.5 py-1.5">
              {note}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[#44506e]">His team&apos;s style does not look like it inflates or hides his chosen traits.</p>
      )}
    </div>
  );
}

export function ResultCard({ player, view, season, position }: { player: PlayerRecord; view: View; season: number; position: string }) {
  const [flipped, setFlipped] = useState(false);
  const [turned, setTurned] = useState(false); // animate only after the first flip, not on page load
  const flip = (to: boolean) => {
    setTurned(true);
    setFlipped(to);
  };
  const pctKey = view === "own" ? "pct_league" : "pct_all";
  const info = player.info;
  const risks = player.hidden_risks.length + player.warnings.length;
  const facts = [
    info.age !== null ? `${info.age} yrs` : null,
    info.foot ? `${info.foot} foot` : null,
    info.height_cm ? `${info.height_cm} cm` : null,
    euro(info.market_value),
  ].filter(Boolean);

  const face = `flex flex-col gap-4 rounded-2xl border-4 border-edge bg-white p-5 text-[#202d4d] shadow-[0_8px_0_var(--edge)] ${turned ? "motion-safe:animate-[nova-flip-in_0.35s_ease-out]" : ""}`;

  return (
    <li>
          {!flipped ? (
          <article key="front" className={face} aria-label={`${player.rank}. ${player.player_name}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border-[3px] border-edge bg-[#202d4d] font-display text-xl italic font-black text-white shadow-[0_4px_0_var(--edge)]">
                {player.rank}
              </span>
              <div className="flex flex-col items-end">
                <span className={`rounded-xl border-[3px] border-edge px-3 font-display text-4xl italic font-black text-white shadow-[0_4px_0_var(--edge)] [text-shadow:0_2px_0_var(--edge)] ${scoreColour(player.score)}`}>
                  {Math.round(player.score)}
                </span>
                <span className="mt-1 text-xs font-bold text-[#44506e]">match score</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-edge bg-white">
                {info.team_logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={info.team_logo} alt="" className="size-9 object-contain" />
                ) : (
                  <span className="font-display text-sm italic font-black">{initials(player.team_name)}</span>
                )}
              </span>
              <div className="flex min-w-0 flex-col">
                <h3 className="truncate font-display text-2xl italic font-black leading-tight">{player.player_name}</h3>
                <span className="truncate text-sm font-semibold text-[#44506e]">
                  {player.team_name} · {info.competition_name}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs font-bold">
              {facts.map((f) => (
                <span key={f} className="rounded-full border-2 border-edge bg-[#f2f4f8] px-2 py-0.5">
                  {f}
                </span>
              ))}
              <span className="rounded-full border-2 border-edge bg-[#f2f4f8] px-2 py-0.5">{player.minutes.toLocaleString("en")} min</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {player.breakdown.map((b) => (
                <TraitBar key={b.trait} label={b.label} valueText={b.value_text} pct={b[pctKey]} view={view} />
              ))}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full border-2 border-edge bg-ready px-2 py-0.5 text-white">✓ {player.strengths.length} strengths</span>
              {player.weak_points.length > 0 && (
                <span className="rounded-full border-2 border-edge bg-[#ffe1cc] px-2 py-0.5">{player.weak_points.length} weak points</span>
              )}
              {risks > 0 && <span className="rounded-full border-2 border-edge bg-primary px-2 py-0.5 text-white">⚠ {risks} to check</span>}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => flip(true)}
                className="flex-1 cursor-pointer rounded-xl border-[3px] border-edge bg-[#202d4d] px-3 py-2 font-display text-lg italic font-black text-white shadow-[0_4px_0_var(--edge)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Scout report ↻
              </button>
              <Link
                href={`/coach/scouting/player/${player.player_id}?season=${season}`}
                className="grid place-items-center rounded-xl border-[3px] border-edge bg-white px-3 py-2 font-display text-lg italic font-black shadow-[0_4px_0_var(--edge)] hover:-translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label={`${player.player_name}: profile and similar players`}
              >
                Profile →
              </Link>
            </div>
          </article>

          ) : (
          <article key="back" className={face} aria-label={`${player.player_name}: scouting report`}>
            <div className="flex flex-col">
              <h3 className="font-display text-2xl italic font-black leading-tight">{player.player_name}</h3>
              <span className="text-sm font-bold text-[#44506e]">
                Match score {Math.round(player.score)} · better than {Math.trunc(player.score_percentile)}% of {position}
              </span>
            </div>
            <ReportList title="Strengths" items={player.strengths} tone="bg-ready" />
            <ReportList title="Weak points" items={player.weak_points} tone="bg-[#ffb84a]" />
            <ReportList title="Hidden risks" items={player.hidden_risks} tone="bg-primary" />
            <ReportList title="Warnings" items={player.warnings} tone="bg-[#ffd84a]" />
            {player.strengths.length + player.weak_points.length + player.hidden_risks.length + player.warnings.length === 0 && (
              <p className="text-sm text-[#44506e]">Nothing stands out either way: a steady profile.</p>
            )}
            <TeamContext player={player} />
            <button
              type="button"
              onClick={() => flip(false)}
              className="mt-auto cursor-pointer rounded-xl border-[3px] border-edge bg-white px-3 py-2 font-display text-lg italic font-black shadow-[0_4px_0_var(--edge)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              ↺ Back to card
            </button>
          </article>
          )}
    </li>
  );
}
