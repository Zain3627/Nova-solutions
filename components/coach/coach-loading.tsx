import { Coach } from "./coach";

export function CoachLoading() {
  return (
    <div role="status" className="nova-coach-late flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <Coach pose="watch" height={220} />
      <p className="font-semibold text-muted-foreground">One moment…</p>
    </div>
  );
}
