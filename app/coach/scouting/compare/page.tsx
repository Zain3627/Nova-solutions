import { redirect } from "next/navigation";
import { CoachSays } from "@/components/coach/coach";
import { PlayerFacts } from "@/components/scouting/player-hero";
import { PageHeader } from "@/components/ui/back-link";
import { Scoreboard } from "@/components/ui/scoreboard";
import { TeamBadge } from "@/components/ui/team-badge";
import { getCoach } from "@/lib/coach";
import { GROUP_ORDER } from "@/lib/scouting/catalogue";
import { availableSeasons } from "@/lib/scouting/data";
import { initials, seasonLabel } from "@/lib/scouting/format";
import { getPlayerProfile, type PlayerProfile, type TraitPercentile } from "@/lib/scouting/profile";
import { ScoutingEmpty } from "../empty";

// Two players side by side: ?a=<player id>&b=<player id>&season=2026.
// Every trait both are measured on, as mirrored bars ("better than X% of his position").

const SIDE = ["bg-primary", "bg-analysing"] as const;
const TIE_MARGIN = 3; // percentile points: closer than this counts as level

function Side({ profile, colour }: { profile: PlayerProfile; colour: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border-4 border-edge bg-card p-5 text-card-foreground shadow-[0_8px_0_var(--edge)]">
      <div className="flex items-center gap-4">
        <TeamBadge name={profile.team_name} code={initials(profile.team_name)} logoUrl={profile.team_logo} size={64} />
        <div className="flex min-w-0 flex-col">
          <span className={`self-start rounded-full border-2 border-edge px-2 text-xs font-bold text-white ${colour}`}>{profile.position_label}</span>
          <h2 className="truncate font-display text-3xl italic font-black leading-tight">{profile.name}</h2>
          <span className="truncate text-sm font-semibold text-muted-foreground">
            {profile.team_name} · {profile.competition_name}
          </span>
        </div>
      </div>
      <PlayerFacts profile={profile} />
    </div>
  );
}

function Row({ a, b }: { a: TraitPercentile; b: TraitPercentile }) {
  const winner = Math.abs(a.pct - b.pct) < TIE_MARGIN ? null : a.pct > b.pct ? 0 : 1;
  const bar = (t: TraitPercentile, side: 0 | 1) => (
    <div className={`flex h-5 overflow-hidden rounded-full border-[3px] border-edge bg-[#e3e8f2] ${side === 0 ? "justify-end" : ""}`}>
      <span className={`h-full ${winner === side ? SIDE[side] : `${SIDE[side]} opacity-45`}`} style={{ width: `${Math.max(0, Math.min(100, t.pct))}%` }} />
    </div>
  );
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_minmax(7rem,auto)_minmax(0,1fr)] items-center gap-3 py-1.5">
      <div className="flex flex-col gap-0.5">
        <span className={`text-right text-sm ${winner === 0 ? "font-black" : "font-semibold text-[#44506e]"}`}>{a.value_text}</span>
        {bar(a, 0)}
      </div>
      <span className="text-center text-sm font-bold leading-tight">{a.label}</span>
      <div className="flex flex-col gap-0.5">
        <span className={`text-sm ${winner === 1 ? "font-black" : "font-semibold text-[#44506e]"}`}>{b.value_text}</span>
        {bar(b, 1)}
      </div>
    </li>
  );
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const query = await searchParams;
  const seasons = await availableSeasons().catch(() => [] as number[]);
  const asked = Number(query.season);
  const season = seasons.includes(asked) ? asked : seasons[0];
  const ids = [Number(query.a), Number(query.b)];
  if (season === undefined || !ids.every(Number.isInteger)) return <ScoutingEmpty text="Pick two players to compare from a player's similar list." />;

  const [a, b] = await Promise.all(ids.map((id) => getPlayerProfile(id, season)));
  if (!a || !b) return <ScoutingEmpty pose="confused" text="I can't find one of those players in this season." />;

  const bTraits = new Map(b.traits.map((t) => [t.key, t]));
  const pairs = a.traits.filter((t) => bTraits.has(t.key)).map((t) => [t, bTraits.get(t.key)!] as const);
  let winsA = 0;
  let winsB = 0;
  for (const [x, y] of pairs) {
    if (Math.abs(x.pct - y.pct) < TIE_MARGIN) continue;
    if (x.pct > y.pct) winsA++;
    else winsB++;
  }
  const groups = GROUP_ORDER.map((g) => ({ group: g, rows: pairs.filter(([t]) => t.group === g) })).filter((g) => g.rows.length);
  const gaps = pairs.map(([x, y]) => ({ label: x.label, gap: x.pct - y.pct }));
  const bestA = [...gaps].sort((p, q) => q.gap - p.gap).slice(0, 2).filter((g) => g.gap >= 15).map((g) => g.label.toLowerCase());
  const bestB = [...gaps].sort((p, q) => p.gap - q.gap).slice(0, 2).filter((g) => g.gap <= -15).map((g) => g.label.toLowerCase());
  const differentPosition = a.position !== b.position;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 pb-16 sm:px-8">
      <PageHeader back={`/coach/scouting/player/${a.player_id}?season=${season}`} backLabel={`Back to ${a.name}`} kicker={`Scouting · ${seasonLabel(season)}`} title="Head to head" />

      <section className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Side profile={a} colour={SIDE[0]} />
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-2xl border-4 border-edge bg-white px-4 py-3 shadow-[0_6px_0_var(--edge)]">
            <Scoreboard home={winsA} away={winsB} />
          </div>
          <span className="text-sm font-bold text-muted-foreground">traits won</span>
        </div>
        <Side profile={b} colour={SIDE[1]} />
      </section>

      <CoachSays pose="clipboard" height={180} crop="bust">
        {a.name} is ahead in {winsA} traits and {b.name} in {winsB}
        {pairs.length - winsA - winsB > 0 ? `; ${pairs.length - winsA - winsB} are level` : ""}.
        {bestA.length > 0 && ` ${a.name} stands out for ${bestA.join(" and ")}.`}
        {bestB.length > 0 && ` ${b.name} stands out for ${bestB.join(" and ")}.`}
        {differentPosition && " They play different positions, so each is measured against his own position."}
      </CoachSays>

      <section className="flex flex-col gap-6 rounded-3xl border-4 border-edge bg-white p-5 text-[#202d4d] shadow-[0_8px_0_var(--edge)] sm:p-8">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(7rem,auto)_minmax(0,1fr)] gap-3 text-sm font-bold">
          <span className="flex items-center justify-end gap-2 truncate">
            {a.name} <span aria-hidden className={`size-3 rounded-full border-2 border-edge ${SIDE[0]}`} />
          </span>
          <span className="text-center text-[#44506e]">better than X% of his position</span>
          <span className="flex items-center gap-2 truncate">
            <span aria-hidden className={`size-3 rounded-full border-2 border-edge ${SIDE[1]}`} /> {b.name}
          </span>
        </div>
        {groups.map(({ group, rows }) => (
          <div key={group} className="flex flex-col gap-1">
            <h3 className="font-display text-xl italic font-black">{group}</h3>
            <ul className="divide-y divide-[#e3e8f2]">
              {rows.map(([x, y]) => (
                <Row key={x.key} a={x} b={y} />
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
