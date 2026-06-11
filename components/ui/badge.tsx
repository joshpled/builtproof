import * as React from "react";
import { cn } from "@/lib/utils";

/* Each tone carries a dark: variant (translucent fill, brighter text) so the
   pastel pills stay readable inside a .theme-dark scope — see globals.css. */
const tones: Record<string, string> = {
  neutral: "bg-bg text-steel border-border dark:text-zinc-400",
  lead: "bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-400/10 dark:text-stone-300 dark:border-stone-400/25",
  quoted: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-300 dark:border-blue-400/25",
  scheduled: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-400/10 dark:text-indigo-300 dark:border-indigo-400/25",
  in_progress: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25",
  paid: "bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-300 dark:border-green-400/25",
  closed: "bg-stone-100 text-stone-500 border-stone-200 dark:bg-stone-400/10 dark:text-stone-400 dark:border-stone-400/20",
  draft: "bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-400/10 dark:text-stone-300 dark:border-stone-400/25",
  sent: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-300 dark:border-blue-400/25",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25",
  void: "bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-300 dark:border-red-400/25",
  danger: "bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-300 dark:border-red-400/25",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: keyof typeof tones | string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide",
        tones[tone] ?? tones.neutral,
        className
      )}
    >
      {String(children).replace(/_/g, " ")}
    </span>
  );
}
