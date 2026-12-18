import Link from "next/link";
import { redirect } from "next/navigation";
import { CoachSays } from "@/components/coach/coach";
import { PlayerHero } from "@/components/scouting/player-hero";
import { SplitBar } from "@/components/scouting/split-bar";
import { PageHeader } from "@/components/ui/back-link";
import { buttonClass } from "@/components/ui/button";
import { getCoach } from "@/lib/coach";
import { availableSeasons } from "@/lib/scouting/data";
import { DEFAULT_WEIGHTS, POSITION_PLURAL, SIMILARITY_WEIGHTS, euro, initials, seasonLabel } from "@/lib/scouting/format";
import { getPlayerProfile } from "@/lib/scouting/profile";
import { getSimilarPlayers, type FootFilter } from "@/lib/scouting/similarity";
import type { Position } from "@/lib/scouting/types";
import { ScoutingEmpty } from "../../empty";
import { ScoutingSearchForm } from "../../search-form";
import { WeightTuner } from "./weight-tuner";

// Player profile: the player card, then the players most similar to him (database function
// similar_players), each with a link to compare the two side by side.
// ?season=2026 picks the season; ?foot=any turns off the same-foot rule for defenders.

const STEP = 12; // players per "show more"
const MAX_LIMIT = 120;

// ?w=style,team,league (any non-negative numbers) -> weights, or null for the default.
function parseWeights(text: unknown): [number, number, number] | null {
  if (typeof text !== "string") return null;
  const parts = text.split(",").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n < 0) || parts.every((n) => n === 0)) return null;
  return parts as [number, number, number];
}

function footNote(foot: FootFilter, name: string): string {
  if (foot.state === "applied") {
    return ` For a defender I only show players with the same preferred foot (${foot.foot}; "Both" counts as either foot).`;
  }
  if (foot.state === "unknown") return ` ${name}'s preferred foot is unknown, so defenders of every foot are shown.`;
  return "";
}

export default async function PlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const { id } = await params;
  const query = await searchParams;
  const playerId = Number(id);
  const seasons = await availableSeasons().catch(() => [] as number[]);
  const askedSeason = Number(query.season);
  const season = seasons.includes(askedSeason) ? askedSeason : seasons[0];
  if (season === undefined || !Number.isInteger(playerId)) return <ScoutingEmpty text="I can't find that player." />;

  const profile = await getPlayerProfile(playerId, season);
  if (!profile) return <ScoutingEmpty pose="confused" text={`I can't find that player in the ${seasonLabel(season)} scouting season.`} />;
  const sameFoot = query.foot !== "any";
  const asked = Number(query.limit);
  const limit = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_LIMIT) : STEP;
  const custom = parseWeights(query.w);
  const weights = custom ?? DEFAULT_WEIGHTS;
  const exact: [number, number, number] = custom ?? [SIMILARITY_WEIGHTS.player, SIMILARITY_WEIGHTS.team, SIMILARITY_WEIGHTS.league];
  const shares = weights.map((w) => Math.round((100 * w) / (weights[0] + weights[1] + weights[2])));
  const similar = await getSimilarPlayers(playerId, season, {
    limit,
    sameFoot,
    weights: custom ? { player: custom[0], team: custom[1], league: custom[2] } : null,
  });
  // Links on this page keep the other choices (season, foot, weights).
  const link = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams({ season: String(season) });
    if (!sameFoot) next.set("foot", "any");
    if (custom) next.set("w", custom.join(","));
    if (limit !== STEP) next.set("limit", String(limit));
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    return `?${next.toString()}`;
  };
  const plural = POSITION_PLURAL[profile.position as Position].toLowerCase();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 pb-16 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader back="/coach/scouting" backLabel="Back to scouting" kicker={`Scouting · ${seasonLabel(season)}`} title="Player profile" />
        <ScoutingSearchForm season={season} placeholder="Find another player" />
      </div>

      <PlayerHero profile={profile} />

      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-3xl italic font-black">Players like {profile.name}</h2>
            <p className="text-muted-foreground">Same position, from other clubs, ranked by how close their game is.</p>
          </div>
          {profile.position === "D" && (
            <div role="group" aria-label="Preferred foot" className="flex overflow-hidden rounded-xl border-[3px] border-edge text-sm font-bold">
              {[
                { label: "Same foot", href: link({ foot: null, limit: null }), on: sameFoot },
                { label: "Any foot", href: link({ foot: "any", limit: null }), on: !sameFoot },
              ].map((o, i) => (
                <Link
                  key={o.label}
                  href={o.href}
                  scroll={false}
                  aria-current={o.on ? "true" : undefined}
                  className={`px-3 py-1.5 ${i ? "border-l-[3px] border-edge" : ""} ${o.on ? "bg-primary text-white" : "bg-white text-[#202d4d] hover:bg-[#f2f4f8]"}`}
                >
                  {o.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        <WeightTuner initial={weights} />

        <CoachSays pose="explain" height={180} crop="bust">
          I compare playing style, his team&apos;s context and his league&apos;s context, then add them up (style {shares[0]}%, team{" "}
          {shares[1]}%, league {shares[2]}%). 100 is a twin, 0 is an ordinary {profile.position_label.toLowerCase()}, and below 0 is the opposite style. It shows
          how alike they play, not who is better.{footNote(similar.foot, profile.name)}
        </CoachSays>

        {similar.players.length === 0 ? (
          <p className="rounded-2xl border-[3px] border-edge bg-card p-6 text-card-foreground">No similar {plural} found for this season.</p>
        ) : (
          <ol className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {similar.players.map((p) => (
              <li
                key={p.player_id}
                className="flex flex-col gap-4 rounded-2xl border-4 border-edge bg-white p-5 text-[#202d4d] shadow-[0_7px_0_var(--edge)] transition-transform duration-150 hover:-translate-y-1 motion-reduce:transition-none"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-edge bg-[#202d4d] font-display text-lg italic font-black text-white">
                    {p.rank}
                  </span>
                  <span className="flex flex-col items-end">
                    <span className="rounded-xl border-[3px] border-edge bg-analysing px-3 font-display text-3xl italic font-black text-white shadow-[0_4px_0_var(--edge)] [text-shadow:0_2px_0_var(--edge)]">
                      {Math.round(100 * p.score)}
                    </span>
                    <span className="mt-1 text-xs font-bold text-[#44506e]">similarity</span>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-edge bg-white">
                    {p.team_logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.team_logo} alt="" className="size-8 object-contain" />
                    ) : (
                      <span className="font-display text-sm italic font-black">{initials(p.team_name)}</span>
                    )}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <h3 className="truncate font-display text-xl italic font-black leading-tight">{p.player_name}</h3>
                    <span className="truncate text-sm font-semibold text-[#44506e]">
                      {p.team_name} · {p.competition_name}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                  {[p.age !== null ? `${p.age} yrs` : null, p.foot ? `${p.foot} foot` : null, euro(p.market_value), `${p.minutes.toLocaleString("en")} min`]
                    .filter(Boolean)
                    .map((f) => (
                      <span key={f} className="rounded-full border-2 border-edge bg-[#f2f4f8] px-2 py-0.5">
                        {f}
                      </span>
                    ))}
                </div>
                <SplitBar player={p.cos_player} team={p.cos_team} league={p.cos_league} weights={exact} />
                <div className="mt-auto flex gap-2">
                  <Link
                    href={`/coach/scouting/compare?a=${playerId}&b=${p.player_id}&season=${season}`}
                    className="flex-1 rounded-xl border-[3px] border-edge bg-primary px-3 py-2 text-center font-display text-lg italic font-black text-white shadow-[0_4px_0_var(--edge)] [text-shadow:0_2px_0_var(--edge)] hover:-translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Compare
                  </Link>
                  <Link
                    href={`/coach/scouting/player/${p.player_id}?season=${season}`}
                    aria-label={`${p.player_name}: profile`}
                    className="grid place-items-center rounded-xl border-[3px] border-edge bg-white px-3 py-2 font-display text-lg italic font-black shadow-[0_4px_0_var(--edge)] hover:-translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Profile →
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}

        {similar.total > similar.players.length && similar.players.length < MAX_LIMIT && (
          <div className="flex flex-col items-center gap-2">
            <Link href={link({ limit: String(limit + STEP) })} scroll={false} className={buttonClass("secondary")}>
              Show more players
            </Link>
            <span className="text-sm font-semibold text-muted-foreground">
              Showing {similar.players.length} of {similar.total}
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
