import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createJob } from "../actions";
import { JobForm } from "@/components/job-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>;
}) {
  const { customer } = await searchParams;
  const d = await getDict();
  const supabase = await createClient();
  const { data: customers } = await supabase
    .from("customers")
    .select("id, name")
    .order("name");

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/jobs" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {d.jobs.title}
      </Link>
      <PageHeader title={d.jobs.newJob} />

      {!customers?.length ? (
        <div className="rounded-(--radius) border border-dashed border-border p-8 text-center text-sm text-muted">
          {d.jobs.addCustomerFirst}{" "}
          <Link href="/customers/new"><Button size="sm" className="ml-2">{d.customers.newCustomer}</Button></Link>
        </div>
      ) : (
        <div className="rounded-(--radius) border border-border bg-surface p-6">
          <JobForm action={createJob} customers={customers} defaultCustomerId={customer} />
        </div>
      )}
    </div>
  );
}
