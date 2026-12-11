import "server-only";

import { createClient } from "@supabase/supabase-js";

// Secret-key client: skips the row rules. ONLY for server code that has
// already checked who the coach is and which club they belong to
// (Website.pdf decision 37: only Nova's server changes tables).
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
