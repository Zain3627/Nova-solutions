import Link from "next/link";
import { type MatchStatus } from "@/components/ui/status-pill";
import { TeamBadge } from "@/components/ui/team-badge";
import type { MatchCard } from "@/lib/opponents";

// Small match card used inside reports and lists. Opens the match page.
export function MatchMini({ m, link = true }: { m: MatchCard; link?: boolean }) {
  const body = (
    <div className="flex items-center justify-between gap-3 rounded-2xl border-[3px] border-edge bg-white px-4 py-3 text-[#202d4d] shadow-[0_5px_0_var(--edge)]">
      <TeamBadge name={m.home.name} code={m.home.name.slice(0, 3).toUpperCase()} logoUrl={m.home.logo} size={44} />
      <div className="flex min-w-0 flex-col items-center">
        <span className="font-display text-2xl italic font-black leading-none">
          {m.homeGoals} – {m.awayGoals}
        </span>
        <span className="truncate text-xs text-[#44506e]">
          {m.home.name} vs {m.away.name}
        </span>
        <span className="text-xs text-[#44506e]">{m.date}</span>
      </div>
      <TeamBadge name={m.away.name} code={m.away.name.slice(0, 3).toUpperCase()} logoUrl={m.away.logo} size={44} />
    </div>
  );
  if (!link) return body;
  return (
    <Link
      href={`/coach/matches/${m.uploadId}`}
      className="block rounded-2xl no-underline transition-[translate] duration-100 hover:-translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
    >
      {body}
    </Link>
  );
}

export function matchPill(status: string): MatchStatus {
  return (["uploading", "uploaded", "analysing", "name_teams", "ready", "failed", "nova_fixing"] as const).includes(
    status as MatchStatus,
  )
    ? (status as MatchStatus)
    : "uploaded";
}
