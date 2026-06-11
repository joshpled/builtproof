import Link from "next/link";
import { Briefcase, Receipt, DollarSign, Users, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { PinNudge } from "@/components/pin-nudge";
import { AnimatedStat } from "@/components/animated-stat";
import { formatDate } from "@/lib/utils";
import { isDemoSession } from "@/lib/demo";
import { getDict, getLocale } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";
import type { JobStatus } from "@/lib/constants";

export default async function DashboardPage() {
  const profile = await getProfile();
  const d = await getDict();
  const locale = await getLocale();
  const supabase = await createClient();

  // Aggregates computed in SQL (one round-trip), recent-jobs list fetched alongside.
  const [{ data: statsData }, { data: recent }, { data: hasPin }] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase
      .from("jobs")
      .select("id, title, status, created_at, customers(name)")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.rpc("has_user_pin"),
  ]);

  const s = (statsData ?? {}) as {
    open_jobs?: number;
    outstanding?: number;
    collected_lifetime?: number;
    collected_month?: number;
    customer_count?: number;
  };
  const openJobs = s.open_jobs ?? 0;
  const collected = s.collected_lifetime ?? 0;
  const outstanding = s.outstanding ?? 0;
  const collectedThisMonth = s.collected_month ?? 0;
  const customerCount = s.customer_count ?? 0;

  const stats = [
    { label: d.dashboard.openJobs, value: openJobs, format: "plain", icon: Briefcase, href: "/jobs" },
    { label: d.dashboard.outstanding, value: outstanding, format: "currency", icon: Receipt, href: "/jobs" },
    { label: d.dashboard.collectedMo, value: collectedThisMonth, format: "currency", icon: DollarSign, href: "/jobs" },
    { label: d.dashboard.customers, value: customerCount ?? 0, format: "plain", icon: Users, href: "/customers" },
  ] as const;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={
          profile?.full_name
            ? t(d.dashboard.welcomeName, { name: profile.full_name.split(" ")[0] })
            : d.dashboard.welcome
        }
        subtitle={profile?.orgs.name}
      />

      {!hasPin && !(await isDemoSession()) && <PinNudge />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, format, icon: Icon, href }, i) => (
          <Link
            key={label}
            href={href}
            className="animate-fade-in-up rounded-(--radius) border border-border bg-surface p-5 transition-colors hover:border-accent"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="label-industrial">{label}</span>
              <Icon size={18} className="text-accent" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight">
              <AnimatedStat value={value} format={format} />
            </p>
          </Link>
        ))}
      </div>

      <div
        className="animate-fade-in-up mt-4 rounded-(--radius) border border-border bg-surface p-5"
        style={{ animationDelay: "280ms" }}
      >
        <p className="label-industrial">{d.dashboard.lifetimeCollected}</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight text-success">
          <AnimatedStat value={collected} format="currency" />
        </p>
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <p className="label-industrial">{d.dashboard.recentJobs}</p>
          <Link href="/jobs" className="flex items-center gap-1 text-sm text-accent hover:underline">
            {d.dashboard.viewAll} <ArrowRight size={14} />
          </Link>
        </div>
        {!recent?.length ? (
          <div className="rounded-(--radius) border border-dashed border-border p-10 text-center text-muted">
            {d.dashboard.noJobsYet}{" "}
            <Link href="/jobs/new" className="font-semibold text-accent hover:underline">{d.dashboard.createFirstJob}</Link>.
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-(--radius) border border-border bg-surface">
            {recent.map((j, i) => {
              const customer = j.customers as unknown as { name: string } | null;
              return (
                <Link
                  key={j.id}
                  href={`/jobs/${j.id}`}
                  className="animate-fade-in-up flex items-center justify-between gap-3 p-4 transition-colors hover:bg-bg"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <div>
                    <p className="font-medium">{j.title}</p>
                    <p className="text-sm text-muted">{customer?.name ?? "—"} · {formatDate(j.created_at, locale)}</p>
                  </div>
                  <Badge tone={j.status}>{d.statuses.job[j.status as JobStatus] ?? j.status}</Badge>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
