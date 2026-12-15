import type { CoachPose } from "@/components/coach/coach";

// Greeting and coach pose by the time in Cairo, like the rest of the app.
export function timeOfDay(now = new Date()): { greeting: string; pose: CoachPose } {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", hourCycle: "h23" }).format(now));
  if (hour >= 5 && hour < 12) return { greeting: "Good morning", pose: "coffee" };
  if (hour >= 12 && hour < 17) return { greeting: "Good afternoon", pose: "neutral" };
  if (hour >= 17 && hour < 23) return { greeting: "Good evening", pose: "neutral" };
  return { greeting: "Working late", pose: "yawn" };
}
