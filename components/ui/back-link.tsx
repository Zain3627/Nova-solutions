import Link from "next/link";
import { Ball } from "@/components/football";

// Square chunky "back" button used in page headers.
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="grid size-12 shrink-0 place-items-center rounded-xl border-[3px] border-edge bg-secondary text-secondary-foreground shadow-[0_5px_0_var(--edge)] transition-[translate,box-shadow] duration-100 active:translate-y-1 active:shadow-none focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 5 8 12l7 7" />
      </svg>
    </Link>
  );
}

// Page title row: back button + small label + big title.
export function PageHeader({ back, backLabel, kicker, title }: { back: string; backLabel: string; kicker: string; title: string }) {
  return (
    <header className="flex items-center gap-4">
      <BackLink href={back} label={backLabel} />
      <div className="flex min-w-0 flex-col">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <Ball className="size-4" />
          {kicker}
        </span>
        <h1 className="font-display text-4xl italic font-black leading-tight">{title}</h1>
      </div>
    </header>
  );
}
