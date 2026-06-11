import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Mail, MapPin, Plus, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/utils";
import { getDict, getLocale } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";
import type { JobStatus } from "@/lib/constants";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const d = await getDict();
  const locale = await getLocale();
  const supabase = await createClient();

  const { data: customer } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .single();
  if (!customer) notFound();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, status, scheduled_date, created_at")
    .eq("customer_id", id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {d.customers.title}
      </Link>
      <PageHeader
        title={customer.name}
        action={
          <Link href={`/customers/${id}/edit`}>
            <Button variant="outline" size="sm"><Pencil size={16} /> {d.common.edit}</Button>
          </Link>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Contact */}
        <div className="rounded-(--radius) border border-border bg-surface p-5 md:col-span-1">
          <p className="label-industrial mb-3">{d.customers.contact}</p>
          <div className="space-y-2 text-sm">
            {customer.phone && <p className="flex items-center gap-2"><Phone size={15} className="text-muted" />{customer.phone}</p>}
            {customer.email && <p className="flex items-center gap-2"><Mail size={15} className="text-muted" />{customer.email}</p>}
            {customer.address && <p className="flex items-center gap-2"><MapPin size={15} className="text-muted" />{customer.address}</p>}
            {customer.notes && <p className="mt-3 border-t border-border pt-3 text-muted">{customer.notes}</p>}
          </div>
        </div>

        {/* Jobs */}
        <div className="md:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <p className="label-industrial">{d.customers.jobs}</p>
            <Link href={`/jobs/new?customer=${id}`}>
              <Button size="sm"><Plus size={16} /> {d.customers.newJob}</Button>
            </Link>
          </div>
          {!jobs?.length ? (
            <div className="rounded-(--radius) border border-dashed border-border p-8 text-center text-sm text-muted">
              {d.customers.noJobsForCustomer}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {jobs.map((j) => (
                <Link key={j.id} href={`/jobs/${j.id}`} className="flex items-center justify-between gap-3 rounded-(--radius) border border-border bg-surface p-4 transition-colors hover:border-accent">
                  <div>
                    <p className="font-medium">{j.title}</p>
                    <p className="text-xs text-muted">
                      {j.scheduled_date
                        ? t(d.customers.scheduledOn, { date: formatDate(j.scheduled_date, locale) })
                        : t(d.customers.createdOn, { date: formatDate(j.created_at, locale) })}
                    </p>
                  </div>
                  <Badge tone={j.status}>{d.statuses.job[j.status as JobStatus] ?? j.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
