"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// Mounted only for users who have a PIN. While the tab is visible and the user is
// active, it pings the heartbeat to slide the 15-min unlock window forward so a long
// form entry (no navigation) doesn't lock mid-work. Once the window has truly lapsed
// the heartbeat returns 401 and we refresh so the layout gate sends them to /lock.
export function UnlockKeepalive() {
  const router = useRouter();
  const last = useRef(0);

  useEffect(() => {
    async function ping() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - last.current < 55_000) return; // throttle to ~once/min
      last.current = now;
      try {
        const res = await fetch("/api/unlock/heartbeat", { method: "POST" });
        if (res.status === 401) router.refresh();
      } catch {
        // offline / transient — ignore, the cookie just expires naturally
      }
    }

    const id = setInterval(ping, 60_000);
    const onVisible = () => ping();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pointerdown", onVisible);
    window.addEventListener("keydown", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerdown", onVisible);
      window.removeEventListener("keydown", onVisible);
    };
  }, [router]);

  return null;
}
