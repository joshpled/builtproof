"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Lock, X } from "lucide-react";

const KEY = "bp_pin_nudge_dismissed";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}
function isDismissed() {
  return localStorage.getItem(KEY) === "1";
}

// Gentle, dismissible prompt to set up a PIN. Non-blocking — honors the
// "no mandatory pre-steps" principle. Only rendered when the user has no PIN.
// The persisted "dismissed" flag is read via useSyncExternalStore (server snapshot
// = not dismissed) so there's no setState-in-effect and no hydration mismatch.
export function PinNudge() {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => false);
  const [hidden, setHidden] = useState(false);

  if (dismissed || hidden) return null;

  return (
    <div className="mb-6 flex items-center gap-3 rounded-[--radius] border border-accent/30 bg-accent/5 p-4">
      <Lock size={18} className="shrink-0 text-accent" />
      <p className="flex-1 text-sm">
        Tired of signing in? Set a quick-unlock PIN to jump back in fast.{" "}
        <Link href="/settings" className="font-semibold text-accent hover:underline">
          Set it up
        </Link>
      </p>
      <button
        onClick={() => {
          localStorage.setItem(KEY, "1");
          setHidden(true);
        }}
        aria-label="Dismiss"
        className="shrink-0 text-muted hover:text-ink"
      >
        <X size={16} />
      </button>
    </div>
  );
}
