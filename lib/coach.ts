import "server-only";

import { cache } from "react";
import { verifySession } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

// "Is this signed-in person a coach, and for which club?"
// Answered from OUR tables (coaches + coach_clubs + customer_clubs, migration 1),
// never from user_metadata, which the user can edit (code review, issue 1).
// Row rules in Supabase already limit what this person can read.

export type CoachInfo = {
  coachId: string;
  name: string;
  email: string;
  isClubAdmin: boolean;
  club: {
    clubId: number;
    name: string;
    teamId: number | null;
    teamName: string;
    iconId: string | null; // SofaScore id = file name in public/club-icons
  };
};

type Row = {
  name: string;
  email: string;
  coach_clubs: {
    has_left: boolean;
    is_club_admin: boolean;
    customer_clubs: {
      club_id: number;
      name: string;
      teams: { id: number; name: string; source_id: number | null } | null;
    } | null;
  }[];
};

export const getCoach = cache(async (): Promise<CoachInfo | null> => {
  const user = await verifySession();
  const supabase = await createClient();

  const { data } = await supabase
    .from("coaches")
    .select(
      "name, email, coach_clubs(has_left, is_club_admin, customer_clubs(club_id, name, teams(id, name, source_id)))",
    )
    .eq("coach_id", user.id)
    .maybeSingle<Row>();

  // One active club per coach for now (a coach who left sees nothing).
  const link = data?.coach_clubs.find((c) => !c.has_left && c.customer_clubs);
  if (!data || !link?.customer_clubs) return null;

  const club = link.customer_clubs;
  return {
    coachId: user.id,
    name: data.name,
    email: data.email,
    isClubAdmin: link.is_club_admin,
    club: {
      clubId: club.club_id,
      name: club.name,
      teamId: club.teams?.id ?? null,
      teamName: club.teams?.name ?? club.name,
      iconId: club.teams?.source_id != null ? String(club.teams.source_id) : null,
    },
  };
});
