import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { ReadyStamp } from "@/components/ui/ready-stamp";
import { Ribbon } from "@/components/ui/ribbon";
import { StatBar } from "@/components/ui/stat-bar";
import { StatusPill } from "@/components/ui/status-pill";
import { TeamBadge } from "@/components/ui/team-badge";

// Welcome page, repainted in the Captain Maged look (Dec 2026).
// Same words and links as before; only the look changed.

// Speed lines behind the headline (Website.pdf decision 20).
const streaks = [
  { top: "8%", left: "-4%", width: "46%", o: "opacity-30" },
  { top: "34%", left: "-10%", width: "30%", o: "opacity-20" },
  { top: "62%", left: "-2%", width: "38%", o: "opacity-25" },
  { top: "86%", left: "-8%", width: "26%", o: "opacity-15" },
];

const audiences = [
  {
    href: "/signup?role=fan",
    tag: "For fans",
    title: "Explore player statistics",
    text: "Switch between supported leagues and seasons, then compare category leaderboards.",
    cta: "Create a fan account",
  },
  {
    href: "/signup?role=pro",
    tag: "For coaches",
    title: "Access your club workspace",
    text: "Use a focused dashboard for the scouting and tactical sections available to your club.",
    cta: "Create a coach account",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-background font-sans text-foreground">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6"
      >
        <Link href="/" aria-label="Nova Solution home" className="flex items-center gap-3 no-underline">
          <span className="grid size-10 place-items-center rounded-xl border-[3px] border-edge bg-primary font-display text-xl italic font-black text-white shadow-[0_4px_0_var(--edge)]">
            N
          </span>
          <span className="font-display text-2xl italic font-black">Nova Solution</span>
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/login" className={buttonClass("secondary", "sm")}>
            Sign in
          </Link>
          <Link href="/signup" className={buttonClass("primary", "sm")}>
            Create account
          </Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col gap-6">
          <span className="text-sm font-semibold text-muted-foreground">Football data workspace</span>
          <div className="relative isolate">
            {streaks.map((s, i) => (
              <span
                key={i}
                aria-hidden
                className={`absolute -z-10 h-1.5 rounded-full bg-white ${s.o}`}
                style={{ top: s.top, left: s.left, width: s.width }}
              />
            ))}
            <h1 className="font-display text-5xl italic font-black leading-[1.02] sm:text-6xl">
              Football data,
              <br />
              clearly organized.
            </h1>
          </div>
          <p className="max-w-xl text-lg text-muted-foreground">
            Browse player statistics as a fan, or access a dedicated club workspace as a coach.
          </p>
          <div className="flex flex-wrap gap-5 pt-2">
            <Link href="/signup" className={buttonClass()}>
              Create an account
            </Link>
            <Link href="/login" className={buttonClass("secondary")}>
              Sign in
            </Link>
          </div>
        </div>

        <div aria-label="Example of a finished match in Nova" className="flex flex-col gap-8 pt-6">
          <ReadyStamp show>
            <div>
              <Ribbon>Al Ahly vs Zamalek</Ribbon>
              <div className="-mt-3 flex items-center justify-between gap-4 rounded-2xl border-4 border-edge bg-white px-6 pb-5 pt-8 text-[#202d4d] shadow-[0_7px_0_var(--edge)]">
                <TeamBadge name="Al Ahly" code="AHL" color="#c8102e" textColor="#fff" size={64} />
                <div className="flex flex-col items-center gap-2">
                  <span className="font-display text-4xl italic font-black leading-none">2 – 1</span>
                  <StatusPill status="ready" />
                </div>
                <TeamBadge name="Zamalek" code="ZAM" color="#f4f4f4" textColor="#c8102e" size={64} />
              </div>
            </div>
          </ReadyStamp>
          <div className="flex flex-col gap-4 rounded-2xl border-4 border-edge bg-card p-6 text-card-foreground shadow-[0_7px_0_var(--edge)]">
            <StatBar label="Al Ahly pressing" value={80} />
            <StatBar label="Attacks finished" value={55} />
          </div>
          <span className="text-sm text-muted-foreground">Sample match and numbers.</span>
        </div>
      </section>

      <section className="bg-card py-16 text-card-foreground">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6">
          <h2 className="font-display text-4xl italic font-black">Choose your workspace</h2>
          <div className="grid gap-8 md:grid-cols-2">
            {audiences.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="group flex flex-col gap-3 rounded-3xl border-4 border-edge bg-background p-7 text-foreground no-underline shadow-[0_7px_0_var(--edge)] transition-[translate,box-shadow] duration-100 hover:-translate-y-1 hover:shadow-[0_11px_0_var(--edge)] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
              >
                <span className="text-sm font-semibold text-muted-foreground">{a.tag}</span>
                <h3 className="font-display text-3xl italic font-black leading-tight">{a.title}</h3>
                <p className="text-muted-foreground">{a.text}</p>
                <span className="mt-2 font-semibold text-primary">
                  {a.cta} <span aria-hidden>→</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-8 text-sm text-muted-foreground sm:px-6">
        <span>Nova Solution</span>
        <span>Football data workspace</span>
      </footer>
    </main>
  );
}
