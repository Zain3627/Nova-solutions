import Link from "next/link";
import { CoachSays } from "@/components/coach/coach";
import type { CoachPose } from "@/components/coach/coach";
import { buttonClass } from "@/components/ui/button";

// A friendly full-page message for the scouting pages (no data, bad link, server trouble).

export function ScoutingEmpty({
  text,
  pose = "shrug",
  href = "/coach/scouting",
  action = "Back to scouting",
}: {
  text: string;
  pose?: CoachPose;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-4 py-16">
      <CoachSays pose={pose} height={260} crop="bust">
        {text}
      </CoachSays>
      <Link href={href} className={buttonClass("secondary", "sm")}>
        {action}
      </Link>
    </div>
  );
}
