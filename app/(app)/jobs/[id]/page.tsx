import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, FileText, Plus, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { StatusSelect } from "@/components/status-select";
import { NextStepCard } from "@/components/next-step-card";
import { FilesSection } from "@/components/files-section";
import { createDocument } from "@/app/(app)/documents/actions";
import type { FlowDoc } from "@/lib/next-step";
import { formatCurrency, formatDate } from "@/lib/utils";
import { isDemoSession } from "@/lib/demo";
import type { DocStatus, DocType, JobStatus } from "@/lib/constants";
import { getDict, getLocale } from "@/lib/i18n/server";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) notFound();
  const d = await getDict();
  const locale = await getLocale();
  const supabase = await createClient();

  const { data: job } = await supabase
    .from("jobs")
    .select("*, customers(id, name, phone, address)")
    .eq("id", id)
    .single();
  if (!job) notFound();

  const { data: documents } = await supabase
    .from("documents")
    .select("id, type, number, status, total, created_at, signed_at, sign_token")
    .eq("job_id", id)
    .order("created_at", { ascending: false });

  const { data: files } = await supabase
    .from("files")
    .select("id, name, storage_path, size, created_at")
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
        <ArrowLeft size={16} /> {d.jobs.title}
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
            <Button variant="outline" size="sm"><Pencil size={16} /> {d.common.edit}</Button>
          </Link>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Status + details */}
        <div className="space-y-4 md:col-span-1">
          <div className="rounded-(--radius) border border-border bg-surface p-5">
            <p className="label-industrial mb-2">{d.jobs.status}</p>
            <StatusSelect jobId={id} status={job.status as JobStatus} />
          </div>
          <div className="rounded-(--radius) border border-border bg-surface p-5 text-sm">
            <p className="label-industrial mb-2">{d.jobs.details}</p>
            <p className="text-muted">{d.jobs.scheduled}</p>
            <p className="mb-2 font-medium">{formatDate(job.scheduled_date, locale)}</p>
            {customer.address && (
              <>
                <p className="text-muted">{d.jobs.address}</p>
                <p className="mb-2 font-medium">{customer.address}</p>
              </>
            )}
            {job.description && (
              <>
                <p className="text-muted">{d.jobs.description}</p>
                <p className="font-medium">{job.description}</p>
              </>
            )}
          </div>
        </div>

        {/* Documents */}
        <div className="md:col-span-2">
          <NextStepCard
            jobId={id}
            jobStatus={job.status}
            docs={(documents ?? []) as FlowDoc[]}
          />
          <div className="mb-3 flex items-center justify-between">
            <p className="label-industrial">{d.jobs.documents}</p>
            {/* Forms, not links: document creation is a mutation and must never
                run on a GET (link prefetch would mint phantom drafts). */}
            <div className="flex gap-2">
              {(["proposal", "invoice", "receipt"] as const).map((t) => (
                <form key={t} action={createDocument.bind(null, id, t)}>
                  <Button size="sm" variant="outline"><Plus size={14} /> {d.pdf[t]}</Button>
                </form>
              ))}
            </div>
          </div>
          {!documents?.length ? (
            <div className="rounded-(--radius) border border-dashed border-border p-8 text-center text-sm text-muted">
              {d.jobs.noDocuments}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {documents.map((doc) => (
                <Link key={doc.id} href={`/documents/${doc.id}`} className="flex items-center justify-between gap-3 rounded-(--radius) border border-border bg-surface p-4 transition-colors hover:border-accent">
                  <div className="flex items-center gap-3">
                    <FileText size={18} className="text-muted" />
                    <div>
                      <p className="font-medium">{d.pdf[doc.type as DocType] ?? doc.type} #{doc.number}</p>
                      <p className="text-xs text-muted">{formatDate(doc.created_at, locale)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {doc.signed_at && (
                      <ShieldCheck size={16} className="text-success" aria-label={d.jobs.signed} />
                    )}
                    <span className="font-semibold">{formatCurrency(doc.total)}</span>
                    <Badge tone={doc.status}>{d.statuses.doc[doc.status as DocStatus] ?? doc.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-6">
            <FilesSection
              orgId={profile.org_id}
              jobId={id}
              initialFiles={files ?? []}
              readOnly={await isDemoSession()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
