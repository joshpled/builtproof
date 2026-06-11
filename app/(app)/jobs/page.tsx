import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/utils";
import { JOB_STATUSES } from "@/lib/constants";
import { getDict, getLocale } from "@/lib/i18n/server";

export default async function JobsPage() {
  const d = await getDict();
  const locale = await getLocale();
  const supabase = await createClient();
  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, status, scheduled_date, created_at, customers(name)")
    .order("created_at", { ascending: false });

  const counts = Object.fromEntries(JOB_STATUSES.map((s) => [s, 0])) as Record<string, number>;
  jobs?.forEach((j) => (counts[j.status] += 1));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={d.jobs.title}
        subtitle={d.jobs.subtitle}
        action={
          <Link href="/jobs/new">
            <Button><Plus size={18} /> {d.jobs.newJob}</Button>
          </Link>
        }
      />

      {/* Pipeline summary */}
      <div className="mb-6 flex flex-wrap gap-2">
        {JOB_STATUSES.map((s, i) => (
          <span
            key={s}
            className="animate-fade-in-up flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <Badge tone={s}>{d.statuses.job[s]}</Badge>
            <span className="font-semibold tabular-nums">{counts[s]}</span>
          </span>
        ))}
      </div>

      {!jobs?.length ? (
        <div className="rounded-(--radius) border border-dashed border-border p-12 text-center text-muted">
          {d.jobs.emptyList}
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-(--radius) border border-border bg-surface">
          {jobs.map((j, i) => {
            const customer = j.customers as unknown as { name: string } | null;
            return (
              <Link
                key={j.id}
                href={`/jobs/${j.id}`}
                className="animate-fade-in-up flex items-center justify-between gap-3 p-4 transition-colors hover:bg-bg"
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              >
                <div className="min-w-0">
                  <p className="font-semibold">{j.title}</p>
                  <p className="text-sm text-muted">
                    {customer?.name ?? "—"}
                    {j.scheduled_date && ` · ${formatDate(j.scheduled_date, locale)}`}
                  </p>
                </div>
                <Badge tone={j.status}>{d.statuses.job[j.status as (typeof JOB_STATUSES)[number]] ?? j.status}</Badge>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
