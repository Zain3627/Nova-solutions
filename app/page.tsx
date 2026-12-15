import Image from "next/image";
import Link from "next/link";
import { GrassPatch } from "@/components/football";
import { buttonClass } from "@/components/ui/button";

// Welcome page: one headline, one main button, the two Nova coaches on the pitch,
// then three short steps and the two workspaces.

const steps = [
  { title: "Upload the match", text: "Name both teams and the score, then add the video." },
  { title: "Follow it", text: "See each match go from upload to ready in one list." },
  { title: "Plan the next one", text: "Pick an opponent and build a report before you play them." },
];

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
    text: "Switch between leagues and seasons, then compare category leaderboards.",
    cta: "Create a fan account",
  },
  {
    href: "/signup?role=pro",
    tag: "For coaches",
    title: "Access your club workspace",
    text: "Scouting and tactical analysis for your club, in one place.",
    cta: "Create a coach account",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-background font-sans text-foreground">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link href="/" aria-label="Nova Solution home" className="flex items-center gap-3 no-underline">
          <span className="grid size-12 place-items-center rounded-xl border-[3px] border-edge bg-primary font-display text-2xl sm:size-14 sm:text-3xl italic font-black text-white">
            N
          </span>
          <span className="font-display text-3xl italic font-black sm:text-4xl">Nova Solution</span>
        </Link>
        <Link href="/login" className={buttonClass("secondary", "sm")}>
          Sign in
        </Link>
      </nav>

      <section className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:py-16">
        <div className="flex flex-col items-start gap-6">
          <div className="relative isolate">
            {streaks.map((s, i) => (
              <span
                key={i}
                aria-hidden
                className={`absolute -z-10 h-1.5 rounded-full bg-white ${s.o}`}
                style={{ top: s.top, left: s.left, width: s.width }}
              />
            ))}
            <h1 className="font-display text-5xl italic font-black leading-[1.05] sm:text-[4rem]">
              Football data,
              <br />
              clearly organized.
            </h1>
          </div>
          <p className="max-w-lg text-xl text-muted-foreground sm:text-2xl">
            Player statistics for fans, and a club workspace for coaches.
          </p>
          <Link href="/signup" className={buttonClass()}>
            Create an account
          </Link>
        </div>

        <div className="relative isolate mx-auto flex w-full max-w-xs justify-center pb-5 sm:max-w-sm lg:w-[350px]">
          <GrassPatch />
          <Image
            src="/coach/duo.webp"
            alt="The two Nova coaches standing back to back"
            width={527}
            height={900}
            loading="eager"
            className="h-[270px] w-auto sm:h-[360px]"
          />
        </div>
      </section>

      <section className="border-t-4 border-edge py-16">
        <ol className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2">
              <span className="font-display text-4xl italic font-black text-primary">{i + 1}</span>
              <h2 className="font-display text-2xl italic font-black">{step.title}</h2>
              <p className="text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-card py-16 text-card-foreground">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 md:grid-cols-2">
          {audiences.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="flex flex-col gap-3 rounded-3xl border-4 border-edge bg-background p-7 text-foreground no-underline transition-[translate] duration-100 hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
            >
              <span className="text-sm font-semibold text-muted-foreground">{a.tag}</span>
              <h2 className="font-display text-3xl italic font-black leading-tight">{a.title}</h2>
              <p className="text-muted-foreground">{a.text}</p>
              <span className="mt-2 font-semibold text-primary">
                {a.cta} <span aria-hidden>→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-5xl px-4 py-8 text-sm text-muted-foreground sm:px-6">
        {/* Secret door: looks like plain text. */}
        <Link href="/believe" className="cursor-default">
          Nova Solution
        </Link>
      </footer>
    </main>
  );
}
