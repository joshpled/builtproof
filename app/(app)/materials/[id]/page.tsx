import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { MaterialListEditor } from "@/components/material-list-editor";
import { PageHeader } from "@/components/page-header";
import type { MaterialListStatus, MaterialStore } from "@/lib/constants";

type DbItem = {
  name: string;
  model: string | null;
  qty: number;
  unit: string | null;
  store: MaterialStore;
  hd_price: number | null;
  lowes_price: number | null;
  unit_cost: number;
  markup_pct: number | null;
  notes: string | null;
  position: number;
};

export default async function MaterialListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) notFound();
  const supabase = await createClient();

  const { data: list } = await supabase
    .from("material_lists")
    .select("*, jobs(id, title), material_items(*)")
    .eq("id", id)
    .single();
  if (!list) notFound();

  let documents: {
    id: string;
    type: string;
    number: number | null;
    signed_at: string | null;
  }[] = [];
  if (list.job_id) {
    const { data } = await supabase
      .from("documents")
      .select("id, type, number, signed_at")
      .eq("job_id", list.job_id)
      .order("created_at", { ascending: false });
    documents = data ?? [];
  }

  const job = list.jobs as unknown as { id: string; title: string } | null;
  const items = ((list.material_items as DbItem[]) ?? []).sort(
    (a, b) => a.position - b.position
  );
  const org = profile.orgs;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={job ? `/jobs/${job.id}` : "/materials"}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={16} /> {job ? job.title : "Materials"}
      </Link>
      <PageHeader
        title={list.name}
        subtitle={job ? `For ${job.title}` : "Standalone list"}
      />

      <MaterialListEditor
        listId={id}
        initial={{
          name: list.name,
          markup_pct: Number(list.markup_pct) || 0,
          status: list.status as MaterialListStatus,
          notes: list.notes,
          items,
        }}
        org={{
          name: org.name,
          zip: org.materials_zip,
          hd_store_id: org.hd_store_id,
          lowes_store_id: org.lowes_store_id,
        }}
        job={job}
        documents={documents}
        attachedDocumentId={list.document_id}
      />
    </div>
  );
}
