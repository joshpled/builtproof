import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, FileText, Plus, ShieldCheck, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { createMaterialList } from "@/app/(app)/materials/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { StatusSelect } from "@/components/status-select";
import { FilesSection } from "@/components/files-section";
import { formatCurrency, formatDate } from "@/lib/utils";
import { titleCase, type JobStatus } from "@/lib/constants";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) notFound();
  const supabase = await createClient();

  const { data: job } = await supabase
    .from("jobs")
    .select("*, customers(id, name, phone, address)")
    .eq("id", id)
    .single();
  if (!job) notFound();

  const { data: documents } = await supabase
    .from("documents")
    .select("id, type, number, status, total, created_at, signed_at")
    .eq("job_id", id)
    .order("created_at", { ascending: false });

  const { data: files } = await supabase
    .from("files")
    .select("id, name, storage_path, size, created_at")
    .eq("job_id", id)
    .order("created_at", { ascending: false });

  const { data: materialLists } = await supabase
    .from("material_lists")
    .select("id, name, status, material_items(qty, unit_cost)")
    .eq("job_id", id)
    .order("created_at", { ascending: false });

  const customer = job.customers as unknown as {
    id: string;
    name: string;
    phone: string | null;
    address: string | null;
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/jobs" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> Jobs
      </Link>
      <PageHeader
        title={job.title}
        subtitle={
          <Link href={`/customers/${customer.id}`} className="text-accent hover:underline">
            {customer.name}
          </Link>
        }
        action={
          <Link href={`/jobs/${id}/edit`}>
            <Button variant="outline" size="sm"><Pencil size={16} /> Edit</Button>
          </Link>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Status + details */}
        <div className="space-y-4 md:col-span-1">
          <div className="rounded-[--radius] border border-border bg-surface p-5">
            <p className="label-industrial mb-2">Status</p>
            <StatusSelect jobId={id} status={job.status as JobStatus} />
          </div>
          <div className="rounded-[--radius] border border-border bg-surface p-5 text-sm">
            <p className="label-industrial mb-2">Details</p>
            <p className="text-muted">Scheduled</p>
            <p className="mb-2 font-medium">{formatDate(job.scheduled_date)}</p>
            {customer.address && (
              <>
                <p className="text-muted">Address</p>
                <p className="mb-2 font-medium">{customer.address}</p>
              </>
            )}
            {job.description && (
              <>
                <p className="text-muted">Description</p>
                <p className="font-medium">{job.description}</p>
              </>
            )}
          </div>
        </div>

        {/* Documents */}
        <div className="md:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <p className="label-industrial">Documents</p>
            <div className="flex gap-2">
              {(["proposal", "invoice", "receipt"] as const).map((t) => (
                <Link key={t} href={`/documents/new?job=${id}&type=${t}`}>
                  <Button size="sm" variant="outline"><Plus size={14} /> {titleCase(t)}</Button>
                </Link>
              ))}
            </div>
          </div>
          {!documents?.length ? (
            <div className="rounded-[--radius] border border-dashed border-border p-8 text-center text-sm text-muted">
              No documents yet. Create a proposal, invoice, or receipt.
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-[--radius] border border-border bg-surface">
              {documents.map((d) => (
                <Link key={d.id} href={`/documents/${d.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-bg">
                  <div className="flex items-center gap-3">
                    <FileText size={18} className="text-muted" />
                    <div>
                      <p className="font-medium">{titleCase(d.type)} #{d.number}</p>
                      <p className="text-xs text-muted">{formatDate(d.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {d.signed_at && (
                      <ShieldCheck size={16} className="text-success" aria-label="Signed" />
                    )}
                    <span className="font-semibold">{formatCurrency(d.total)}</span>
                    <Badge tone={d.status}>{d.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Materials */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="label-industrial">Materials</p>
              <form action={createMaterialList.bind(null, id)}>
                <Button size="sm" variant="outline" type="submit">
                  <Plus size={14} /> New list
                </Button>
              </form>
            </div>
            {!materialLists?.length ? (
              <div className="rounded-[--radius] border border-dashed border-border p-8 text-center text-sm text-muted">
                No materials lists yet. Build one to compare store prices and print a pickup list.
              </div>
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-[--radius] border border-border bg-surface">
                {materialLists.map((m) => {
                  const mItems = (m.material_items as { qty: number; unit_cost: number }[]) ?? [];
                  const cost = mItems.reduce(
                    (s, i) => s + Math.round((i.qty || 0) * (i.unit_cost || 0)),
                    0
                  );
                  return (
                    <Link
                      key={m.id}
                      href={`/materials/${m.id}`}
                      className="flex items-center justify-between gap-3 p-4 hover:bg-bg"
                    >
                      <div className="flex items-center gap-3">
                        <ListChecks size={18} className="text-muted" />
                        <div>
                          <p className="font-medium">{m.name}</p>
                          <p className="text-xs text-muted">
                            {mItems.length} item{mItems.length === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">{formatCurrency(cost)}</span>
                        <Badge
                          tone={
                            m.status === "ordered"
                              ? "completed"
                              : m.status === "archived"
                                ? "closed"
                                : "draft"
                          }
                        >
                          {m.status}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6">
            <FilesSection orgId={profile.org_id} jobId={id} initialFiles={files ?? []} />
          </div>
        </div>
      </div>
    </div>
  );
}
