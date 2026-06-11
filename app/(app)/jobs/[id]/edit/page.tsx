import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { updateJob, deleteJob } from "../../actions";
import { JobForm } from "@/components/job-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const d = await getDict();
  const supabase = await createClient();
  const [{ data: job }, { data: customers }] = await Promise.all([
    supabase.from("jobs").select("*").eq("id", id).single(),
    supabase.from("customers").select("id, name").order("name"),
  ]);
  if (!job) notFound();

  const update = updateJob.bind(null, id);
  const remove = deleteJob.bind(null, id);

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/jobs/${id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {d.common.back}
      </Link>
      <PageHeader title={d.jobs.editJob} />
      <div className="rounded-(--radius) border border-border bg-surface p-6">
        <JobForm action={update} customers={customers ?? []} values={job} />
      </div>
      <form action={remove} className="mt-6">
        <Button type="submit" variant="danger" size="sm">{d.jobs.deleteJob}</Button>
      </form>
    </div>
  );
}
