"use client";

import { useState } from "react";
import { AnimatePresence, m, type Variants } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDict } from "@/lib/i18n/client";
import { t } from "@/lib/i18n/t";
import { cn } from "@/lib/utils";
import {
  DashboardScreen,
  LanguageScreen,
  PaidScreen,
  ProposalScreen,
  SignScreen,
} from "./tour-screens";

/* Variants (not literal exit objects) so AnimatePresence resolves the exit
   direction from the `custom` value at exit time — a literal object would
   capture the direction from the render before the click and slide the
   outgoing screen the wrong way on Back. */
const slide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: 48 * dir }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: -48 * dir }),
};

export function GuidedTour() {
  const d = useDict();
  const tour = d.marketing.tour;
  const [{ index, dir }, setState] = useState({ index: 0, dir: 1 });

  // Screen and copy zipped together so they can never desync.
  const steps = [
    { Screen: DashboardScreen, title: tour.step1Title, caption: tour.step1Caption },
    { Screen: ProposalScreen, title: tour.step2Title, caption: tour.step2Caption },
    { Screen: SignScreen, title: tour.step3Title, caption: tour.step3Caption },
    { Screen: PaidScreen, title: tour.step4Title, caption: tour.step4Caption },
    { Screen: LanguageScreen, title: tour.step5Title, caption: tour.step5Caption },
  ];
  const { Screen } = steps[index];

  const goTo = (next: number) => {
    if (next < 0 || next >= steps.length) return;
    setState({ index: next, dir: next > index ? 1 : -1 });
  };

  return (
    <section id="tour" className="scroll-mt-20 bg-section-glow">
      <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{tour.title}</h2>
          <p className="mt-4 text-lg text-muted">{tour.body}</p>
        </div>
        <div
          className="mt-12 grid items-center gap-8 md:grid-cols-[0.9fr_1.1fr]"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") goTo(index + 1);
            if (e.key === "ArrowLeft") goTo(index - 1);
          }}
        >
          <ol className="order-2 flex flex-col gap-2 md:order-1">
            {steps.map((step, i) => (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === index ? "step" : undefined}
                  className={cn(
                    "w-full rounded-xl border px-4 py-3 text-left transition-colors",
                    i === index
                      ? "border-accent/50 bg-surface"
                      : "border-transparent hover:border-border hover:bg-surface/60"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums transition-colors",
                        i === index ? "bg-accent text-accent-fg" : "bg-surface-raised text-muted"
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className={cn("font-semibold", i === index ? "text-ink" : "text-muted")}>
                      {step.title}
                    </span>
                  </span>
                  {i === index ? (
                    <span className="mt-2 block text-sm leading-relaxed text-muted">
                      {step.caption}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ol>
          <div className="order-1 md:order-2">
            <div className="overflow-hidden rounded-2xl border border-border bg-chrome shadow-2xl shadow-black/50">
              <div className="flex items-center gap-1.5 px-4 py-3" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              </div>
              {/* zinc-950 ≈ the app's dark bg; light screens (SignScreen) paint their own. */}
              <div className="relative h-[360px] overflow-hidden bg-zinc-950">
                <AnimatePresence mode="wait" custom={dir}>
                  <m.div
                    key={index}
                    className="absolute inset-0"
                    custom={dir}
                    variants={slide}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  >
                    <Screen />
                  </m.div>
                </AnimatePresence>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm font-medium text-muted">
                {t(tour.stepOf, { current: index + 1, total: steps.length })}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  aria-label={tour.prev}
                >
                  <ArrowLeft size={16} />
                  {tour.prev}
                </Button>
                <Button
                  size="sm"
                  onClick={() => goTo(index + 1)}
                  disabled={index === steps.length - 1}
                  aria-label={tour.next}
                >
                  {tour.next}
                  <ArrowRight size={16} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
