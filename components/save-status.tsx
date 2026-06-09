"use client";

import { Check, Loader2, AlertTriangle, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDict } from "@/lib/i18n/client";
import type { SaveStatus } from "@/lib/use-autosave";

// Color-coded autosave indicator (kept obvious for non-technical users).
export function SaveStatusBadge({
  status,
  onRetry,
}: {
  status: SaveStatus;
  onRetry?: () => void;
}) {
  const d = useDict();
  if (status === "idle") return null;

  const map = {
    unsaved: { text: d.saveStatus.unsaved, cls: "text-accent", icon: Pencil, spin: false },
    saving: { text: d.saveStatus.saving, cls: "text-muted", icon: Loader2, spin: true },
    saved: { text: d.saveStatus.saved, cls: "text-success", icon: Check, spin: false },
    error: { text: d.saveStatus.errorRetry, cls: "text-danger", icon: AlertTriangle, spin: false },
  } as const;
  const m = map[status];
  const Icon = m.icon;

  return (
    <button
      type="button"
      onClick={status === "error" ? onRetry : undefined}
      disabled={status !== "error"}
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold",
        m.cls,
        status === "error" && "underline"
      )}
    >
      <Icon size={14} className={m.spin ? "animate-spin" : undefined} />
      {m.text}
    </button>
  );
}
