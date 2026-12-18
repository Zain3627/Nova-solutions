import { StatBar } from "@/components/ui/stat-bar";
import { TeamBadge } from "@/components/ui/team-badge";
import { euro, initials } from "@/lib/scouting/format";
import type { PlayerProfile } from "@/lib/scouting/profile";

// The big player card at the top of the profile page (and each side of compare).

export function PlayerFacts({ profile }: { profile: PlayerProfile }) {
  const facts: [string, string][] = [
    ["Age", profile.age !== null ? String(profile.age) : "–"],
    ["Foot", profile.foot ?? "–"],
    ["Height", profile.height_cm ? `${profile.height_cm} cm` : "–"],
    ["Value", euro(profile.market_value)],
    ["Minutes", profile.minutes.toLocaleString("en")],
    ["Country", profile.country ?? "–"],
  ];
  return (
    <dl className="grid grid-cols-3 gap-2">
      {facts.map(([label, value]) => (
        <div key={label} className="flex flex-col rounded-xl border-[3px] border-edge bg-white px-3 py-2 text-[#202d4d]">
          <dt className="text-xs font-bold text-[#44506e]">{label}</dt>
          <dd className="truncate font-display text-lg italic font-black">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PlayerHero({ profile }: { profile: PlayerProfile }) {
  const ranked = [...profile.traits].sort((a, b) => b.pct - a.pct);
  const best = ranked.slice(0, 6);
  const weakest = ranked.filter((t) => t.pct < 25).slice(-3).reverse();
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-8 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-5">
          <TeamBadge name={profile.team_name} code={initials(profile.team_name)} logoUrl={profile.team_logo} size={92} />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="self-start rounded-full border-[3px] border-edge bg-primary px-3 text-sm font-bold text-white">
              {profile.position_label}
            </span>
            <h2 className="font-display text-4xl italic font-black leading-tight sm:text-5xl">{profile.name}</h2>
            <span className="font-semibold text-muted-foreground">
              {profile.team_name} · {profile.competition_name}
            </span>
          </div>
        </div>
        <PlayerFacts profile={profile} />
      </div>
      <div className="flex flex-col gap-4 rounded-2xl border-[3px] border-edge bg-white p-5 text-[#202d4d]">
        <h3 className="font-display text-2xl italic font-black">Best traits</h3>
        <p className="-mt-3 text-sm text-[#44506e]">Bars: better than this share of all {profile.position_label.toLowerCase()}s.</p>
        {best.map((t) => (
          <StatBar key={t.key} label={`${t.label} · ${t.value_text}`} value={t.pct} />
        ))}
        {weakest.length > 0 && (
          <p className="text-sm">
            <b>Weak spots:</b> {weakest.map((t) => `${t.label} (${t.value_text})`).join(", ")}.
          </p>
        )}
      </div>
    </section>
  );
}
