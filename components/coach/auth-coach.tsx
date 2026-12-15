"use client";

import { useSearchParams } from "next/navigation";
import { CoachSays, type CoachPose } from "./coach";

// The coach on the login page. He covers his eyes while a hidden password is
// being typed, and waves goodbye after sign-out (/login?bye=1).
export function AuthCoach({ typing, shown, touched, error }: { typing: boolean; shown: boolean; touched: boolean; error: boolean }) {
  const bye = useSearchParams().get("bye") === "1";

  const [pose, line]: [CoachPose, string] = typing
    ? shown
      ? ["neutral", "Okay, I'm looking now."]
      : ["cover-eyes", "No peeking, promise."]
    : error
      ? ["encourage", "That didn't match. Have another go."]
      : touched
        ? ["neutral", "Ready when you are."]
        : bye
          ? ["welcome", "See you at training!"]
          : ["welcome", "Welcome back!"];

  return (
    <CoachSays pose={pose} height={270} crop="bust">
      {line}
    </CoachSays>
  );
}
