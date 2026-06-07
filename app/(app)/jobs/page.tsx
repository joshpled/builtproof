import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/utils";
import { JOB_STATUSES } from "@/lib/constants";

export default async function JobsPage() {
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
        title="Jobs"
        subtitle="Track every project from lead to paid."
        action={
          <Link href="/jobs/new">
            <Button><Plus size={18} /> New job</Button>
          </Link>
        }
      />

      {/* Pipeline summary */}
      <div className="mb-6 flex flex-wrap gap-2">
        {JOB_STATUSES.map((s) => (
          <span key={s} className="flex items-center gap-2 rounded-[--radius] border border-border bg-surface px-3 py-1.5 text-sm">
            <Badge tone={s}>{s}</Badge>
            <span className="font-semibold">{counts[s]}</span>
          </span>
        ))}
      </div>

      {!jobs?.length ? (
        <div className="rounded-[--radius] border border-dashed border-border p-12 text-center text-muted">
          No jobs yet. Create one to start tracking.
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-[--radius] border border-border bg-surface">
          {jobs.map((j) => {
            const customer = j.customers as unknown as { name: string } | null;
            return (
              <Link key={j.id} href={`/jobs/${j.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-bg">
                <div className="min-w-0">
                  <p className="font-semibold">{j.title}</p>
                  <p className="text-sm text-muted">
                    {customer?.name ?? "—"}
                    {j.scheduled_date && ` · ${formatDate(j.scheduled_date)}`}
                  </p>
                </div>
                <Badge tone={j.status}>{j.status}</Badge>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
