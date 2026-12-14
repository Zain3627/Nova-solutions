import "server-only";

import { createClient } from "@/lib/supabase/server";

// Calls to the Nova API (NOVA-TACTICAL-ANALYSIS/api.py) from the website's server.
// The API is the only one that changes tables (with Nova's secret key); it checks
// who the coach is from the login token sent here. The browser sends the video to
// the API itself (upload-panel.tsx), with the same token.

export const NOVA_API_URL = process.env.NEXT_PUBLIC_NOVA_API_URL ?? "http://localhost:8000";

export async function novaFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (session) headers.set("Authorization", `Bearer ${session.access_token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(`${NOVA_API_URL}${path}`, { ...init, headers, cache: "no-store" });
}

// The API's message for a refused call ({"detail": "..."}), or a general one.
export async function apiMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body.detail === "string") return body.detail;
  } catch {
    // not JSON
  }
  return "Something went wrong. Try again.";
}

// Passes an API file (team picture, report page) on to the browser, or 404.
export async function passFile(path: string): Promise<Response> {
  let res: Response;
  try {
    res = await novaFetch(path);
  } catch {
    return new Response("Nova is not reachable", { status: 503 });
  }
  if (!res.ok) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/octet-stream", "Cache-Control": "private, no-store" },
  });
}
