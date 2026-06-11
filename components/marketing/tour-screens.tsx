"use client";

import { Check } from "lucide-react";
import { useDict, useLocale } from "@/lib/i18n/client";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { formatCurrency } from "@/lib/utils";
import {
  DEMO_SIGNATURE_PATH,
  demoCustomer,
  demoDashboard,
  demoDocNumber,
  demoLines,
  demoSubtotalCents,
  demoTaxCents,
  demoTotalCents,
} from "@/lib/marketing/demo-fixtures";

/* Miniature replicas of real app screens for the guided tour. They depict the
   light app UI, so they intentionally use fixed light colors (zinc/emerald/...)
   that must NOT flip with the surrounding dark marketing theme. Type sizes are
   fixed px for the same reason — these are illustrations, not themed UI. */

function StatusPill({ label, className }: { label: string; className: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${className}`}>
      {label}
    </span>
  );
}

export function DashboardScreen() {
  const d = useDict();
  const locale = useLocale();
  const stats = [
    { label: d.dashboard.openJobs, value: String(demoDashboard.openJobs) },
    { label: d.dashboard.outstanding, value: formatCurrency(demoDashboard.outstandingCents, locale) },
    { label: d.dashboard.collectedMo, value: formatCurrency(demoDashboard.collectedMonthCents, locale) },
  ];
  const jobs = [
    { title: d.marketing.mockup.job, status: d.statuses.job.in_progress, tone: "bg-amber-50 text-amber-700" },
    { title: d.jobs.jobTitlePlaceholder, status: d.statuses.job.scheduled, tone: "bg-indigo-50 text-indigo-700" },
    { title: d.marketing.mockup.line3, status: d.statuses.job.paid, tone: "bg-emerald-50 text-emerald-700" },
  ];
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <p className="text-[13px] font-bold text-zinc-900">{d.nav.dashboard}</p>
      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="animate-fade-in-up rounded-lg border border-zinc-200 bg-white p-2.5"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <p className="text-[9px] font-semibold uppercase tracking-wide text-zinc-500">{stat.label}</p>
            <p className="mt-1 text-[15px] font-extrabold tabular-nums text-zinc-900">{stat.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[11px] font-semibold text-zinc-700">{d.dashboard.recentJobs}</p>
      <div className="flex flex-col gap-1.5">
        {jobs.map((job, i) => (
          <div
            key={job.title}
            className="animate-fade-in-up flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2"
            style={{ animationDelay: `${250 + i * 90}ms` }}
          >
            <span className="truncate pr-2 text-[11px] font-medium text-zinc-800">{job.title}</span>
            <StatusPill label={job.status} className={job.tone} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProposalScreen() {
  const d = useDict();
  const locale = useLocale();
  const mk = d.marketing.mockup;
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-bold text-zinc-900">
          {mk.proposal} #{demoDocNumber}
        </p>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          {d.saveStatus.saved}
        </span>
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
        {d.documents.lineItems}
      </p>
      <div className="flex flex-col gap-1.5">
        {demoLines.map((line, i) => (
          <div
            key={line.key}
            className="animate-fade-in-up flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2"
            style={{ animationDelay: `${i * 110}ms` }}
          >
            <span className="truncate pr-2 text-[11px] font-medium text-zinc-800">{mk[line.key]}</span>
            <span className="text-[11px] font-semibold tabular-nums text-zinc-900">
              {formatCurrency(line.cents, locale)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-1 border-t border-zinc-200 pt-2">
        <div className="flex justify-between text-[10px] text-zinc-500">
          <span>{mk.subtotal}</span>
          <span className="tabular-nums">{formatCurrency(demoSubtotalCents, locale)}</span>
        </div>
        <div className="flex justify-between text-[10px] text-zinc-500">
          <span>{mk.tax}</span>
          <span className="tabular-nums">{formatCurrency(demoTaxCents, locale)}</span>
        </div>
        <div className="flex justify-between text-[13px] font-bold text-zinc-900">
          <span>{mk.total}</span>
          <span className="tabular-nums">{formatCurrency(demoTotalCents, locale)}</span>
        </div>
      </div>
    </div>
  );
}

export function SignScreen() {
  const d = useDict();
  const locale = useLocale();
  const mk = d.marketing.mockup;
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <p className="text-[13px] font-bold text-zinc-900">{mk.signToApprove}</p>
      <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
        <p className="text-[11px] font-semibold text-zinc-800">
          {mk.proposal} #{demoDocNumber} · {mk.job}
        </p>
        <p className="mt-0.5 text-[13px] font-bold tabular-nums text-zinc-900">
          {formatCurrency(demoTotalCents, locale)}
        </p>
      </div>
      <div className="relative flex flex-1 flex-col justify-end rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-3">
        <svg viewBox="0 0 200 60" className="absolute inset-x-6 top-4 h-16">
          <path
            d={DEMO_SIGNATURE_PATH}
            fill="none"
            stroke="#1c1917"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        <p className="border-t border-zinc-300 pt-1 text-[10px] text-zinc-500">{demoCustomer}</p>
      </div>
      <div className="flex justify-center">
        <span className="animate-scale-in inline-flex -rotate-3 items-center gap-1 rounded border-2 border-emerald-600 px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wide text-emerald-700" style={{ animationDelay: "350ms" }}>
          <Check size={13} strokeWidth={3} />
          {mk.signedBadge}
        </span>
      </div>
    </div>
  );
}

export function PaidScreen() {
  const d = useDict();
  const locale = useLocale();
  const mk = d.marketing.mockup;
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-bold text-zinc-900">
          {mk.invoice} #{demoDocNumber}
        </p>
        <span className="animate-scale-in inline-flex rotate-3 rounded border-2 border-emerald-600 px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wide text-emerald-700" style={{ animationDelay: "300ms" }}>
          {mk.paidBadge}
        </span>
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
        <div className="flex justify-between text-[12px] font-bold text-zinc-900">
          <span>{mk.total}</span>
          <span className="tabular-nums">{formatCurrency(demoTotalCents, locale)}</span>
        </div>
      </div>
      <div
        className="animate-fade-in-up flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2"
        style={{ animationDelay: "180ms" }}
      >
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check size={10} strokeWidth={3.5} />
          </span>
          {mk.paymentReceived}
        </span>
        <span className="text-[11px] font-semibold tabular-nums text-emerald-800">
          {formatCurrency(demoTotalCents, locale)}
        </span>
      </div>
      <div className="mt-auto flex justify-between border-t border-zinc-200 pt-2 text-[11px] font-semibold text-zinc-700">
        <span>{d.documents.balance}</span>
        <span className="tabular-nums text-emerald-700">{formatCurrency(0, locale)}</span>
      </div>
    </div>
  );
}

/* Shows the same proposal in the OTHER language — the per-document language
   pick is the differentiator this step sells. */
export function LanguageScreen() {
  const locale = useLocale();
  const other = locale === "es" ? "en" : "es";
  const om = dictionaries[other].marketing.mockup;
  const labels = { en: "EN", es: "ES" } as const;
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-bold text-zinc-900">
          {om.proposal} #{demoDocNumber}
        </p>
        <span className="flex overflow-hidden rounded-full border border-zinc-300 text-[10px] font-bold">
          <span className="px-2 py-0.5 text-zinc-400">{labels[locale]}</span>
          <span className="bg-accent px-2 py-0.5 text-accent-fg">{labels[other]}</span>
        </span>
      </div>
      <p className="text-[10px] text-zinc-500">
        {demoCustomer} · {om.job}
      </p>
      <div className="flex flex-col gap-1.5">
        {demoLines.map((line, i) => (
          <div
            key={line.key}
            className="animate-fade-in-up flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2"
            style={{ animationDelay: `${i * 110}ms` }}
          >
            <span className="truncate pr-2 text-[11px] font-medium text-zinc-800">{om[line.key]}</span>
            <span className="text-[11px] font-semibold tabular-nums text-zinc-900">
              {formatCurrency(line.cents, other)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-auto flex justify-between border-t border-zinc-200 pt-2 text-[13px] font-bold text-zinc-900">
        <span>{om.total}</span>
        <span className="tabular-nums">{formatCurrency(demoTotalCents, other)}</span>
      </div>
    </div>
  );
}
