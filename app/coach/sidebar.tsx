"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/lib/auth-actions";
import { AccountSettings } from "@/app/account-settings/account-settings";
import { Button } from "@/components/ui/button";
import { TeamBadge } from "@/components/ui/team-badge";

// Coach side menu, repainted in the Captain Maged look (Dec 2026).

const icon = {
  home: <path d="M3 11.5 12 4l9 7.5M6 10v10h12V10" />,
  scout: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  opponents: (
    <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z" />
  ),
  tactics: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M12 4v16" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

const navigation = [
  { href: "/coach", label: "Overview", icon: icon.home },
  { href: "/coach/scouting", label: "Scouting", icon: icon.scout },
  { href: "/coach/tactical-analysis", label: "Tactical analysis", icon: icon.tactics },
  { href: "/coach/opponents", label: "Opponents", icon: icon.opponents, tour: "opponents" },
];

export function CoachSidebar({
  email,
  clubName,
  clubId,
  displayName,
  initialTheme,
}: {
  email: string;
  clubName: string;
  clubId: string;
  displayName: string;
  initialTheme?: "dark" | "light";
}) {
  const pathname = usePathname();

  return (
    <aside className="flex flex-col gap-6 border-b-4 border-edge bg-card px-5 py-6 text-card-foreground lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r-4">
      <Link href="/coach" className="flex items-center gap-3 no-underline">
        <span className="grid size-10 place-items-center rounded-xl border-[3px] border-edge bg-primary font-display text-xl italic font-black text-white shadow-[0_4px_0_var(--edge)]">
          N
        </span>
        <span className="font-display text-2xl italic font-black">Nova Solution</span>
      </Link>

      <div className="flex items-center gap-4 rounded-2xl border-4 border-edge bg-background p-3 shadow-[0_5px_0_var(--edge)]">
        <TeamBadge
          name={clubName}
          code={clubName.slice(0, 3).toUpperCase()}
          logoUrl={clubId ? `/club-icons/${clubId}.png` : null}
          size={56}
        />
        <span className="flex min-w-0 flex-col">
          <small className="text-sm text-muted-foreground">Coaching for</small>
          <b className="truncate font-display text-xl italic font-black">{clubName}</b>
        </span>
      </div>

      <nav aria-label="Coach workspace" className="flex flex-wrap gap-3 lg:flex-col">
        {navigation.map((item) => {
          const active = item.href === "/coach" ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              data-tour={item.tour}
              aria-current={active ? "page" : undefined}
              className={[
                "flex min-h-12 items-center gap-3 rounded-xl border-[3px] px-4 font-semibold no-underline transition-[translate,box-shadow] duration-100",
                "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
                active
                  ? "border-edge bg-primary text-white shadow-[0_5px_0_var(--edge)]"
                  : "border-transparent text-muted-foreground hover:border-edge hover:bg-background hover:text-foreground",
              ].join(" ")}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {item.icon}
              </svg>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-3 border-t-4 border-edge pt-5 lg:mt-auto">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-edge bg-analysing font-display text-lg italic font-black text-white">
            {displayName.slice(0, 1).toUpperCase()}
          </span>
          <div className="flex min-w-0 flex-col">
            <b className="truncate">{displayName}</b>
            <small className="truncate text-sm text-muted-foreground">{email}</small>
          </div>
        </div>
        <AccountSettings email={email} displayName={displayName} clubName={clubName} initialTheme={initialTheme} />
        <form action={signOutAction}>
          <Button type="submit" variant="secondary" size="sm" className="w-full">
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
