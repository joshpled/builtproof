import { cn } from "@/lib/utils";

/* Geometric B monogram built from straight beams with two 45° chamfer cuts.
   Drawn once here; favicon (app/icon.svg) and the OG image reuse this path —
   keep them in sync if the geometry changes. */
export const BRAND_MARK_PATH =
  "M8 4 H38 L44 10 V27 H50 V54 L44 60 H8 Z M20 14 H32 V27 H20 Z M20 37 H38 V50 H20 Z";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden fill="currentColor">
      <path d={BRAND_MARK_PATH} fillRule="evenodd" transform="translate(3 0)" />
    </svg>
  );
}

/* Mark sits on a fixed near-black chip so the logo reads identically on the
   dark marketing theme, the light app, and anything in between. */
export function Logo({
  className,
  chipClassName,
  textClassName,
}: {
  className?: string;
  chipClassName?: string;
  textClassName?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-(--radius) bg-chrome text-accent",
          chipClassName
        )}
      >
        <BrandMark className="h-[62%] w-[62%]" />
      </span>
      <span
        className={cn(
          "text-lg font-extrabold tracking-tight text-ink",
          textClassName
        )}
      >
        Builtproof
      </span>
    </span>
  );
}
