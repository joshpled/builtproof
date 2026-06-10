import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { MaterialListEditor } from "@/components/material-list-editor";
import { PageHeader } from "@/components/page-header";
import type { DocType, MaterialListStatus, MaterialStore } from "@/lib/constants";
import { getDict } from "@/lib/i18n/server";
import { t } from "@/lib/i18n/t";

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
  const d = await getDict();
  const supabase = await createClient();

  const { data: list } = await supabase
    .from("material_lists")
    .select("*, documents(id, type, number, signed_at), material_items(*)")
    .eq("id", id)
    .single();
  if (!list) notFound();

  const document = list.documents as unknown as {
    id: string;
    type: string;
    number: number | null;
    signed_at: string | null;
  } | null;
  // A signed document is a locked legal record — its materials freeze too.
  const locked = !!document?.signed_at;
  const items = ((list.material_items as DbItem[]) ?? []).sort(
    (a, b) => a.position - b.position
  );
  const org = profile.orgs;
  const backHref = document ? `/documents/${document.id}` : "/dashboard";
  const docName = document
    ? `${d.pdf[document.type as DocType] ?? document.type} #${document.number}`
    : null;
  const backLabel = docName ?? d.nav.dashboard;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={backHref}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={16} /> {backLabel}
      </Link>
      <PageHeader
        title={list.name}
        subtitle={
          docName
            ? t(d.materials.billsOnto, { doc: docName })
            : d.materials.materialsListSubtitle
        }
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
        document={document}
        locked={locked}
      />
    </div>
  );
}
