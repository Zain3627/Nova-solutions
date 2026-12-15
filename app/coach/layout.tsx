import { redirect } from "next/navigation";
import { PitchLines } from "@/components/football";
import { verifySession } from "@/lib/dal";
import { getCoach } from "@/lib/coach";
import { CoachSidebar } from "./sidebar";

export default async function CoachLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await verifySession();
  // Our coaches list decides who may enter (the old "profiles" table
  // does not exist in the Supabase project).
  const coach = await getCoach();
  if (!coach) redirect("/");

  const metadata = user.user_metadata ?? {};

  return (
    <div className="min-h-screen bg-background font-sans text-foreground lg:flex">
      <CoachSidebar
        email={coach.email}
        clubName={coach.club.name}
        clubId={coach.club.iconId ?? ""}
        displayName={coach.name}
        initialTheme={metadata.theme === "light" || metadata.theme === "dark" ? metadata.theme : undefined}
      />
      {/* Old colour names still used by not-yet-repainted coach pages. */}
      <main
        className="relative isolate min-w-0 flex-1"
        style={{ "--lime": "var(--primary)", "--ink": "var(--edge)", "--panel": "var(--card)", "--line": "rgba(255,255,255,.12)" } as React.CSSProperties}
      >
        {/* Stays in place while the page scrolls; lg:left-72 clears the side menu. */}
        <PitchLines className="fixed inset-y-0 left-0 right-0 -z-10 h-screen w-full lg:left-72 lg:w-[calc(100%-18rem)]" />
        {children}
      </main>
    </div>
  );
}
