import "server-only";

import { createClient } from "@/lib/supabase/server";

// "How many uploads does Al Ahly have left this month?"
// Mirrors the database rule in migration 2 (private.payment_month_start +
// the limit trigger): the month starts on the club's payment day (31st ->
// last day of a short month), counted in Cairo time, and every upload row
// counts, even one still uploading (its slot is held). The database still
// makes the real decision when Upload is pressed; this is only for showing.

const CAIRO = "Africa/Cairo";

// Today's date in Cairo as "YYYY-MM-DD".
function cairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CAIRO }).format(new Date());
}

function lastDay(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate(); // month is 1-12
}

function ymd(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Same steps as private.payment_month_start(started_on, today).
export function paymentMonthStart(startedOn: string, today: string): string {
  const startDay = Number(startedOn.slice(8, 10));
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  const thisC = ymd(y, m, Math.min(startDay, lastDay(y, m)));
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  const prevC = ymd(py, pm, Math.min(startDay, lastDay(py, pm)));
  const candidate = thisC <= today ? thisC : prevC;
  return candidate > startedOn ? candidate : startedOn;
}

// Cairo midnight of a date, as an exact moment (Egypt changes its clock
// in summer, so the offset is looked up for that day).
function cairoMidnight(date: string): string {
  const noon = new Date(`${date}T12:00:00Z`);
  const offset =
    new Intl.DateTimeFormat("en-US", { timeZone: CAIRO, timeZoneName: "longOffset" })
      .formatToParts(noon)
      .find((p) => p.type === "timeZoneName")
      ?.value.replace("GMT", "") || "+02:00";
  return `${date}T00:00:00${offset}`;
}

export type UploadAllowance = {
  planName: string;
  perMonth: number;
  used: number;
  left: number;
  totalUploads: number;
};

export async function getUploadAllowance(clubId: number): Promise<UploadAllowance | null> {
  const supabase = await createClient();

  const { data: club } = await supabase
    .from("customer_clubs")
    .select("plan_started_on, plans(name, matches_per_month)")
    .eq("club_id", clubId)
    .maybeSingle<{
      plan_started_on: string;
      plans: { name: string; matches_per_month: number } | null;
    }>();
  if (!club?.plans) return null;

  const from = paymentMonthStart(club.plan_started_on, cairoToday());

  const [{ count: used }, { count: total }] = await Promise.all([
    supabase
      .from("uploaded_matches")
      .select("upload_id", { count: "exact", head: true })
      .eq("club_id", clubId)
      .gte("uploaded_at", cairoMidnight(from)),
    supabase
      .from("uploaded_matches")
      .select("upload_id", { count: "exact", head: true })
      .eq("club_id", clubId),
  ]);

  const perMonth = club.plans.matches_per_month;
  return {
    planName: club.plans.name,
    perMonth,
    used: used ?? 0,
    left: Math.max(0, perMonth - (used ?? 0)),
    totalUploads: total ?? 0,
  };
}
