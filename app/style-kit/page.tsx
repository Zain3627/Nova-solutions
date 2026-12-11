import { Button } from "@/components/ui/button";
import { StarBadge } from "@/components/ui/star-badge";
import { StatBar } from "@/components/ui/stat-bar";
import { TeamBadge } from "@/components/ui/team-badge";
import { DialogDemo, MatchCardDemo } from "./demos";

// A page that shows Nova's shared pieces in one place, so the team can
// check them before they are used across the 15 pages.
// Teams, scores and numbers here are samples.
export const metadata = { title: "Nova style kit" };

function Panel({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-6 rounded-3xl border-4 border-edge bg-card p-6 text-card-foreground sm:p-8">
      <h2 className="font-display text-2xl italic font-black">{name}</h2>
      {children}
    </section>
  );
}

export default function StyleKitPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-background px-4 py-12 font-sans text-foreground sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="font-display text-5xl italic font-black leading-tight">Nova style kit</h1>
          <p className="text-muted-foreground">
            The seven game pieces, ready for every page. Teams and numbers are samples.
          </p>
        </header>

        <Panel name="1 · Chunky buttons">
          <div className="flex flex-wrap items-center gap-6">
            <Button>Upload match</Button>
            <Button variant="secondary">Cancel upload</Button>
            <Button size="sm">Try again</Button>
            <Button disabled>Upload match</Button>
          </div>
        </Panel>

        <div className="grid gap-8 md:grid-cols-2">
          <Panel name="2 · Stat bars">
            <div className="flex flex-col gap-4">
              <StatBar label="Pressing" value={80} />
              <StatBar label="Attacks finished" value={55} />
              <StatBar label="Shape kept" value={68} />
            </div>
          </Panel>

          <Panel name="3 · Team badges">
            <div className="flex flex-wrap items-start gap-8 pb-2">
              {[
                { name: "Al Ahly", code: "AHL", color: "#c8102e", textColor: "#fff" },
                { name: "Zamalek", code: "ZAM", color: "#f4f4f4", textColor: "#c8102e" },
                { name: "Pyramids", code: "PYR", color: "#1d3f8f", textColor: "#fff" },
              ].map((t) => (
                <div key={t.code} className="flex flex-col items-center gap-4">
                  <TeamBadge {...t} />
                  <span className="text-sm font-semibold">{t.name}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Panel name="4 + 6 · Ready stamp and ribbon">
            <MatchCardDemo />
          </Panel>

          <div className="flex flex-col gap-8">
            <Panel name="5 · Pop-up box">
              <DialogDemo />
            </Panel>
            <Panel name="7 · Star badge">
              <div className="flex flex-wrap items-center gap-6">
                <StarBadge value={3} label="uploads left this month" />
                <div className="flex flex-col gap-1">
                  <span className="font-display text-2xl italic font-black leading-tight">
                    Uploads left this month
                  </span>
                  <span className="text-muted-foreground">Al Ahly · Basic plan, 4 a month</span>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </main>
  );
}
