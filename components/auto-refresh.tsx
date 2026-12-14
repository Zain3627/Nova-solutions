"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Re-reads the page's server data every few seconds (for statuses that change
// while the page is open). Renders nothing.
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
