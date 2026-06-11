import { cn } from "@/lib/utils";

/* The demo's SIGNED/PAID stamp (hero mockup): pops in oversized and settles
   with a slight tilt. The stamp-in keyframes in globals.css read the tilt
   from the CSS vars set here, so the final rotation persists after the
   animation (fill: both). */
export function Stamp({
  tilt = "left",
  className,
  children,
}: {
  tilt?: "left" | "right";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "animate-stamp-in inline-flex shrink-0 items-center gap-1 rounded border-2 border-success px-2.5 py-0.5 text-sm font-bold uppercase tracking-wide text-success dark:border-emerald-500 dark:text-emerald-400",
        tilt === "right" && "[--stamp-tilt:3deg] [--stamp-tilt-from:8deg]",
        className
      )}
    >
      {children}
    </span>
  );
}
