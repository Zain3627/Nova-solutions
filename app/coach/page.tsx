import Link from "next/link";
import { redirect } from "next/navigation";
import { Coach } from "@/components/coach/coach";
import { CoachTour } from "@/components/coach/coach-tour";
import { buttonClass } from "@/components/ui/button";
import { StarBadge } from "@/components/ui/star-badge";
import { getCoach } from "@/lib/coach";
import { verifySession } from "@/lib/dal";
import { timeOfDay } from "@/lib/time-of-day";
import { getUploadAllowance } from "@/lib/uploads";

// Coach home, repainted in the Captain Maged look (Dec 2026).
// The upload count is real: it comes from our uploaded_matches table.

const suites = [
  {
    href: "/coach/scouting",
    tag: "Recruitment",
    title: "Scouting intelligence",
    text: "Search across every covered league, compare player profiles, and build evidence-led shortlists.",
    tags: ["Player search", "Similarity", "Shortlists"],
    cta: "Open scouting",
  },
  {
    href: "/coach/tactical-analysis",
    tag: "Match preparation",
    title: "Tactical analysis",
    text: "Upload footage, map formations and space, then turn match events into an actionable game plan.",
    tags: ["Video", "Formations", "Danger map"],
    cta: "Open analysis",
  },
];

export default async function CoachPage() {
  const coach = await getCoach();
  if (!coach) redirect("/");
  const clubName = coach.club.name;
  const firstName = coach.name.split(" ")[0];
  const allowance = await getUploadAllowance(coach.club.clubId);
  const user = await verifySession();
  const now = timeOfDay();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-8">
      <header className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted-foreground">Coach workspace · {clubName}</span>
        <h1 className="font-display text-4xl italic font-black leading-tight">
          {now.greeting}, {firstName}.
        </h1>
        <CoachTour seen={user.user_metadata?.coach_tour_seen === true} />
        </div>
        <Coach pose={now.pose} height={240} crop="bust" />
      </header>

      <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground shadow-[0_8px_0_var(--edge)] sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-5">
          <h2 className="font-display text-4xl italic font-black leading-[1.05] sm:text-5xl">
            Turn every match into an advantage.
          </h2>
          <p className="max-w-xl text-lg text-muted-foreground">
            Your central workspace for player recruitment and tactical preparation. Start with one of the
            analysis suites below.
          </p>
          <div>
            <Link data-tour="upload" href="/coach/tactical-analysis" className={buttonClass()}>
              Upload match
            </Link>
          </div>
        </div>
        {allowance && (
          <div className="flex items-center gap-5 rounded-2xl border-4 border-edge bg-background p-5">
            <StarBadge value={allowance.left} label="uploads left this month" size={110} />
            <div className="flex flex-col gap-1">
              <span className="font-display text-2xl italic font-black leading-tight">
                Uploads left
                <br />
                this month
              </span>
              <span className="text-sm text-muted-foreground">
                {allowance.planName} plan · {allowance.perMonth} a month
              </span>
            </div>
          </div>
        )}
      </section>

      <section data-tour="suites" className="flex flex-col gap-5">
        <h2 className="font-display text-3xl italic font-black">Analysis suites</h2>
        <div className="grid gap-8 md:grid-cols-2">
          {suites.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="flex flex-col gap-3 rounded-3xl border-4 border-edge bg-card p-7 text-card-foreground no-underline shadow-[0_7px_0_var(--edge)] transition-[translate,box-shadow] duration-100 hover:-translate-y-1 hover:shadow-[0_11px_0_var(--edge)] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
            >
              <span className="text-sm font-semibold text-muted-foreground">{s.tag}</span>
              <h3 className="font-display text-3xl italic font-black leading-tight">{s.title}</h3>
              <p className="text-muted-foreground">{s.text}</p>
              <div className="flex flex-wrap gap-2">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-full border-2 border-edge bg-background px-3 py-0.5 text-sm font-semibold">
                    {t}
                  </span>
                ))}
              </div>
              <span className="mt-2 font-semibold text-primary">
                {s.cta} <span aria-hidden>→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6 rounded-3xl border-4 border-edge bg-card p-7 text-card-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl italic font-black">
            {allowance && allowance.totalUploads > 0 ? "Your matches" : "Ready for your first analysis"}
          </h2>
          <p className="text-muted-foreground">Recent projects and saved reports will appear here.</p>
        </div>
        <div className="flex gap-8">
          {[
            { n: allowance?.totalUploads ?? 0, label: "Matches uploaded" },
            { n: 10, label: "Covered leagues" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col">
              <b className="font-display text-4xl italic font-black text-primary">{s.n}</b>
              <small className="text-sm text-muted-foreground">{s.label}</small>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
