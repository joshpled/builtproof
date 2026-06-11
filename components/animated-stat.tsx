"use client";

import { useEffect, useState } from "react";
import { COUNT_UP_MS, countUpValue } from "@/lib/count-up";
import { useLocale } from "@/lib/i18n/client";
import { formatCurrency } from "@/lib/utils";

/* Count-up number for dashboard stats. Server-renders the final value (correct
   without JS), then replays 0 → value once on mount via rAF — no motion dep,
   skipped entirely for prefers-reduced-motion. */
export function AnimatedStat({
  value,
  format = "plain",
}: {
  value: number;
  format?: "plain" | "currency";
}) {
  const locale = useLocale();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      setDisplay(countUpValue(elapsed, value));
      if (elapsed < COUNT_UP_MS) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className="tabular-nums">
      {format === "currency" ? formatCurrency(display, locale) : String(display)}
    </span>
  );
}
