import * as React from "react";
import { cn } from "@/lib/utils";

/* Soft borderless status pills — the same recipe as the landing walkthrough
   mockups (keep them in lockstep). Each tone carries a dark: variant
   (translucent fill, brighter text) for the .theme-dark scope — globals.css. */
const tones: Record<string, string> = {
  neutral: "bg-stone-100 text-stone-600 dark:bg-stone-400/10 dark:text-stone-400",
  lead: "bg-stone-100 text-stone-700 dark:bg-stone-400/10 dark:text-stone-300",
  quoted: "bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300",
  scheduled: "bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300",
  in_progress: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  completed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  paid: "bg-green-50 text-green-700 dark:bg-green-400/10 dark:text-green-300",
  closed: "bg-stone-100 text-stone-500 dark:bg-stone-400/10 dark:text-stone-400",
  draft: "bg-stone-100 text-stone-700 dark:bg-stone-400/10 dark:text-stone-300",
  sent: "bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300",
  accepted: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  void: "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300",
  danger: "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300",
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
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tones[tone] ?? tones.neutral,
        className
      )}
    >
      {String(children).replace(/_/g, " ")}
    </span>
  );
}
