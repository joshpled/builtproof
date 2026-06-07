import * as React from "react";
import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  neutral: "bg-bg text-steel border-border",
  lead: "bg-stone-100 text-stone-700 border-stone-200",
  quoted: "bg-blue-50 text-blue-700 border-blue-200",
  scheduled: "bg-indigo-50 text-indigo-700 border-indigo-200",
  in_progress: "bg-amber-50 text-amber-700 border-amber-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-green-50 text-green-700 border-green-200",
  closed: "bg-stone-100 text-stone-500 border-stone-200",
  draft: "bg-stone-100 text-stone-700 border-stone-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  void: "bg-red-50 text-red-700 border-red-200",
  danger: "bg-red-50 text-red-700 border-red-200",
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
