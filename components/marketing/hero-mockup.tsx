"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";
import { useDict, useLocale } from "@/lib/i18n/client";
import { formatCurrency } from "@/lib/utils";
import {
  SCENES,
  STATIC_STEP_INDEX,
  nextIndex,
  stepAt,
  type MockupScene,
} from "@/lib/marketing/mockup-script";
import {
  DEMO_SIGNATURE_PATH,
  demoCustomer,
  demoDocNumber,
  demoLines,
  demoSubtotalCents,
  demoTaxCents,
  demoTotalCents,
} from "@/lib/marketing/demo-fixtures";

/* The screens inside the phone depict the real app in its default dark theme,
   so they use fixed dark colors on purpose — illustrations don't follow the
   page theme. Exception: SignScene shows the customer-facing /sign page, which
   is light in the real product (it mirrors the printed document). */

function Row({ label, cents, show }: { label: string; cents: number; show: boolean }) {
  const locale = useLocale();
  return (
    <AnimatePresence>
      {show ? (
        <m.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2"
        >
          <span className="truncate pr-2 text-[11px] font-medium text-zinc-200">{label}</span>
          <span className="text-[11px] font-semibold tabular-nums text-zinc-100">
            {formatCurrency(cents, locale)}
          </span>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}

function ProposalScene({ phase }: { phase: number }) {
  const d = useDict();
  const locale = useLocale();
  const mk = d.marketing.mockup;
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-bold text-zinc-100">
            {mk.proposal} #{demoDocNumber}
          </p>
          <p className="text-[10px] text-zinc-400">
            {demoCustomer} · {mk.job}
          </p>
        </div>
        <AnimatePresence mode="wait">
          {phase >= 4 ? (
            <m.span
              key="sent"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-full bg-blue-400/10 px-2 py-0.5 text-[10px] font-semibold text-blue-300"
            >
              {mk.statusSent}
            </m.span>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="flex flex-col gap-1.5">
        {demoLines.map((line, i) => (
          <Row key={line.key} label={mk[line.key]} cents={line.cents} show={phase >= i + 1} />
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-1 border-t border-zinc-800 pt-2">
        <div className="flex justify-between text-[10px] text-zinc-400">
          <span>{mk.subtotal}</span>
          <span className="tabular-nums">{phase >= 3 ? formatCurrency(demoSubtotalCents, locale) : "—"}</span>
        </div>
        <div className="flex justify-between text-[10px] text-zinc-400">
          <span>{mk.tax}</span>
          <span className="tabular-nums">{phase >= 3 ? formatCurrency(demoTaxCents, locale) : "—"}</span>
        </div>
        <div className="flex justify-between text-[12px] font-bold text-zinc-100">
          <span>{mk.total}</span>
          <span className="tabular-nums">{phase >= 3 ? formatCurrency(demoTotalCents, locale) : "—"}</span>
        </div>
        <m.div
          animate={phase >= 4 ? { scale: [1, 0.96, 1] } : {}}
          className="mt-1 rounded-lg bg-accent py-2 text-center text-[11px] font-semibold text-accent-fg"
        >
          {mk.sendForSignature}
        </m.div>
      </div>
    </div>
  );
}

function SignScene({ phase }: { phase: number }) {
  const d = useDict();
  const locale = useLocale();
  const mk = d.marketing.mockup;
  return (
    <div className="flex h-full flex-col gap-2 bg-zinc-100 p-3">
      <p className="text-[12px] font-bold text-zinc-900">{mk.signToApprove}</p>
      <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
        <p className="text-[11px] font-semibold text-zinc-800">
          {mk.proposal} #{demoDocNumber}
        </p>
        <p className="text-[10px] text-zinc-500">{mk.job}</p>
        <p className="mt-1 text-[12px] font-bold tabular-nums text-zinc-900">
          {formatCurrency(demoTotalCents, locale)}
        </p>
      </div>
      <div className="relative flex flex-1 flex-col justify-end rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-2">
        <svg viewBox="0 0 200 60" className="absolute inset-x-4 top-3 h-14">
          <m.path
            d={DEMO_SIGNATURE_PATH}
            fill="none"
            stroke="#1c1917"
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: phase >= 1 ? 1 : 0 }}
            transition={{ duration: 1.1, ease: "easeInOut" }}
          />
        </svg>
        <p className="border-t border-zinc-300 pt-1 text-[10px] text-zinc-500">{demoCustomer}</p>
      </div>
      <div className="flex h-7 items-center justify-center">
        <AnimatePresence>
          {phase >= 2 ? (
            <m.span
              initial={{ scale: 1.6, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: -3 }}
              className="inline-flex items-center gap-1 rounded border-2 border-emerald-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700"
            >
              <Check size={12} strokeWidth={3} />
              {mk.signedBadge}
            </m.span>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PaidScene({ phase }: { phase: number }) {
  const d = useDict();
  const locale = useLocale();
  const mk = d.marketing.mockup;
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-bold text-zinc-100">
            {mk.invoice} #{demoDocNumber}
          </p>
          <p className="text-[10px] text-zinc-400">{demoCustomer}</p>
        </div>
        <AnimatePresence>
          {phase >= 1 ? (
            <m.span
              initial={{ scale: 1.6, opacity: 0, rotate: 8 }}
              animate={{ scale: 1, opacity: 1, rotate: 3 }}
              className="rounded border-2 border-emerald-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-400"
            >
              {mk.paidBadge}
            </m.span>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2">
        <div className="flex justify-between text-[12px] font-bold text-zinc-100">
          <span>{mk.total}</span>
          <span className="tabular-nums">{formatCurrency(demoTotalCents, locale)}</span>
        </div>
      </div>
      <AnimatePresence>
        {phase >= 1 ? (
          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-2"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check size={10} strokeWidth={3.5} />
              </span>
              {mk.paymentReceived}
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-emerald-300">
              {formatCurrency(demoTotalCents, locale)}
            </span>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const SCENE_COMPONENTS: Record<MockupScene, (p: { phase: number }) => React.ReactNode> = {
  proposal: ProposalScene,
  sign: SignScene,
  paid: PaidScene,
};

/* Rendered with key={locale} by the hero so a language switch remounts the
   loop from the first frame instead of resetting state mid-scene. */
export function HeroMockup() {
  const d = useDict();
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });
  const [index, setIndex] = useState(0);

  useEffect(() => {
    // Reduced motion: no auto-cycling — settle on the finished-proposal frame.
    // (Deferred via timeout: SSR and first client paint stay on frame 0, so
    // there is no hydration mismatch.)
    if (reduceMotion) {
      const timer = setTimeout(() => setIndex(STATIC_STEP_INDEX), 0);
      return () => clearTimeout(timer);
    }
    if (!inView) return;
    const timer = setTimeout(() => setIndex(nextIndex), stepAt(index).ms);
    return () => clearTimeout(timer);
  }, [index, inView, reduceMotion]);

  const step = stepAt(index);
  const Scene = SCENE_COMPONENTS[step.scene];
  const captions: Record<MockupScene, string> = {
    proposal: d.marketing.mockup.sceneProposal,
    sign: d.marketing.mockup.sceneSign,
    paid: d.marketing.mockup.scenePaid,
  };

  return (
    <div ref={ref} className="relative mx-auto flex w-fit flex-col items-center gap-5">
      <div
        aria-hidden
        className="absolute -inset-10 -z-10 rounded-full bg-accent/20 blur-3xl"
      />
      <div className="w-[270px] rounded-[2.2rem] border border-border bg-chrome p-2.5 shadow-2xl shadow-black/60">
        {/* zinc-950 ≈ the app's dark bg; the light SignScene paints its own. */}
        <div className="flex h-[460px] flex-col overflow-hidden rounded-[1.7rem] bg-zinc-950">
          <div className="flex items-center gap-1.5 bg-chrome px-3 py-2">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-zinc-800 text-accent">
              <BrandMark className="h-3 w-3" />
            </span>
            <span className="text-[10px] font-bold tracking-tight text-zinc-100">Builtproof</span>
          </div>
          <div className="relative flex-1">
            <AnimatePresence mode="wait">
              <m.div
                key={step.scene}
                className="absolute inset-0"
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -28 }}
                transition={{ duration: 0.32, ease: "easeOut" }}
              >
                <Scene phase={step.phase} />
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <AnimatePresence mode="wait">
          <m.p
            key={step.scene}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="text-sm font-medium text-muted"
          >
            {captions[step.scene]}
          </m.p>
        </AnimatePresence>
        <div className="flex gap-1.5" aria-hidden>
          {SCENES.map((scene) => (
            <span
              key={scene}
              className={
                scene === step.scene
                  ? "h-1.5 w-5 rounded-full bg-accent transition-all"
                  : "h-1.5 w-1.5 rounded-full bg-border transition-all"
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
