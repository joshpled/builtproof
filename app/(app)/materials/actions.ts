"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isDemoSession } from "@/lib/demo";
import type { ActionError } from "@/lib/i18n/error-codes";
import type { MaterialStore, MaterialListStatus } from "@/lib/constants";

type DB = Awaited<ReturnType<typeof createClient>>;

export type MaterialItemInput = {
  name: string;
  model: string | null;
  qty: number;
  unit: string | null;
  store: MaterialStore;
  hd_price: number | null; // cents
  lowes_price: number | null; // cents
  unit_cost: number; // cents — resolved cost of the chosen store
  markup_pct: number | null; // per-item override; null => use list markup
  notes: string | null;
};

// A materials list exists only to serve one document. Create-or-open the single
// list bound to this invoice/proposal, then open its builder. No pre-step, no
// standalone list — one click from the document. `bind(null, documentId)` makes
// this usable directly as a <form action> (the FormData arg is ignored).
export async function createMaterialListForDocument(documentId: string) {
  if (await isDemoSession()) redirect(`/documents/${documentId}`);
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  // One list per document — reuse if it already exists.
  const { data: existing } = await supabase
    .from("material_lists")
    .select("id")
    .eq("document_id", documentId)
    .maybeSingle();
  if (existing) redirect(`/materials/${existing.id}`);

  const { data: doc } = await supabase
    .from("documents")
    .select("id, job_id, signed_at")
    .eq("id", documentId)
    .single();
  if (!doc || doc.signed_at) redirect(`/documents/${documentId}`);

  const { data, error } = await supabase
    .from("material_lists")
    .insert({
      org_id: profile.org_id,
      document_id: documentId,
      job_id: doc.job_id,
      name: "Materials",
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  redirect(`/materials/${data.id}`);
}

export async function saveMaterialList(
  id: string,
  payload: {
    name: string;
    markup_pct: number;
    status: MaterialListStatus;
    notes: string | null;
    items: MaterialItemInput[];
  }
) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (await isDemoSession()) return { error: "demoReadOnly" } satisfies ActionError;
  const supabase = await createClient();

  // A signed document is a locked legal record — its materials can't change.
  const { data: owner } = await supabase
    .from("material_lists")
    .select("document_id")
    .eq("id", id)
    .single();
  if (owner?.document_id) {
    const { data: ownerDoc } = await supabase
      .from("documents")
      .select("signed_at")
      .eq("id", owner.document_id)
      .single();
    if (ownerDoc?.signed_at) {
      return { error: "materialsLocked" } satisfies ActionError;
    }
  }

  const cents = (n: number | null) =>
    n != null && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;

  const items = payload.items
    .map((i) => ({
      name: i.name.trim(),
      model: i.model?.trim() || null,
      qty: Number.isFinite(i.qty) && i.qty > 0 ? i.qty : 1,
      unit: i.unit?.trim() || null,
      store: i.store,
      hd_price: cents(i.hd_price),
      lowes_price: cents(i.lowes_price),
      unit_cost: cents(i.unit_cost) ?? 0,
      markup_pct:
        i.markup_pct != null && Number.isFinite(i.markup_pct) ? i.markup_pct : null,
      notes: i.notes?.trim() || null,
    }))
    .filter((i) => i.name || i.unit_cost > 0 || i.hd_price || i.lowes_price);

  const { error: listErr } = await supabase
    .from("material_lists")
    .update({
      name: payload.name.trim() || "Materials",
      markup_pct: Number.isFinite(payload.markup_pct) ? payload.markup_pct : 0,
      status: payload.status,
      notes: payload.notes,
    })
    .eq("id", id);
  if (listErr) throw new Error(listErr.message);

  // Replace items (same delete + reinsert pattern as saveDocument).
  await supabase.from("material_items").delete().eq("list_id", id);
  if (items.length) {
    const rows = items.map((i, idx) => ({
      org_id: profile.org_id,
      list_id: id,
      ...i,
      position: idx,
    }));
    const { error: itErr } = await supabase.from("material_items").insert(rows);
    if (itErr) throw new Error(itErr.message);

    // Grow the per-org autocomplete catalog from named items. Dedupe by
    // case-insensitive name so a list with repeated names doesn't hit the same
    // ON CONFLICT row twice in one upsert.
    const byKey = new Map<string, Record<string, unknown>>();
    for (const i of items) {
      if (!i.name) continue;
      byKey.set(i.name.toLowerCase(), {
        org_id: profile.org_id,
        name: i.name,
        model: i.model,
        unit: i.unit,
        last_store: i.store,
        last_hd_price: i.hd_price,
        last_lowes_price: i.lowes_price,
        last_unit_cost: i.unit_cost,
        last_used_at: new Date().toISOString(),
      });
    }
    const catalog = [...byKey.values()];
    if (catalog.length) {
      await supabase
        .from("material_catalog")
        .upsert(catalog, { onConflict: "org_id,name_key" });
    }
  }

  // Keep an attached document's rolled-up "Materials" line in sync — but never
  // touch a signed document (it's a locked legal record). Reuse the `owner` lookup
  // from the lock check above; the binding can't change within this action.
  if (owner?.document_id) {
    const { data: doc } = await supabase
      .from("documents")
      .select("signed_at")
      .eq("id", owner.document_id)
      .single();
    if (!doc?.signed_at) {
      await syncDocumentMaterials(supabase, profile.org_id, id, owner.document_id);
      revalidatePath(`/documents/${owner.document_id}`);
    }
  }

  revalidatePath(`/materials/${id}`);
  return { ok: true };
}

// Autocomplete source: the org's own saved-materials history.
export async function searchMaterials(query: string) {
  const profile = await getProfile();
  if (!profile) return [];
  const q = query.trim();
  if (q.length < 2) return [];
  const supabase = await createClient();
  const safe = q.replace(/[%_\\]/g, (m) => `\\${m}`);
  const { data } = await supabase
    .from("material_catalog")
    .select("name, model, unit, last_store, last_hd_price, last_lowes_price, last_unit_cost")
    .ilike("name", `%${safe}%`)
    .order("last_used_at", { ascending: false })
    .limit(8);
  return data ?? [];
}

export async function deleteMaterialList(id: string) {
  if (await isDemoSession()) redirect(`/materials/${id}`);
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  // Clear the rolled-up line from any attached document first (FK is set-null,
  // which would otherwise leave a stale "Materials" line behind).
  const { data: list } = await supabase
    .from("material_lists")
    .select("document_id")
    .eq("id", id)
    .single();
  if (list?.document_id) {
    const { data: ownerDoc } = await supabase
      .from("documents")
      .select("signed_at")
      .eq("id", list.document_id)
      .single();
    if (ownerDoc?.signed_at) {
      return { error: "materialsLocked" } satisfies ActionError;
    }
    await supabase
      .from("line_items")
      .delete()
      .eq("document_id", list.document_id)
      .eq("material_list_id", id);
    await recomputeDocTotals(supabase, list.document_id);
  }

  await supabase.from("material_lists").delete().eq("id", id);

  // Back to the owning document (materials only ever live under one).
  if (list?.document_id) {
    revalidatePath(`/documents/${list.document_id}`);
    redirect(`/documents/${list.document_id}`);
  }
  redirect("/dashboard");
}

// ---------- internal helpers (not server actions) ----------

async function syncDocumentMaterials(
  supabase: DB,
  orgId: string,
  listId: string,
  documentId: string
) {
  const { data: list } = await supabase
    .from("material_lists")
    .select("name, markup_pct")
    .eq("id", listId)
    .single();
  if (!list) return;

  const { data: items } = await supabase
    .from("material_items")
    .select("qty, unit_cost, markup_pct")
    .eq("list_id", listId);

  const total = (items ?? []).reduce((sum, it) => {
    const mk = it.markup_pct ?? list.markup_pct ?? 0;
    return sum + Math.round((it.qty ?? 0) * (it.unit_cost ?? 0) * (1 + mk / 100));
  }, 0);

  // Empty / unpriced list => no "Materials" line on the document at all.
  if (total <= 0) {
    await supabase
      .from("line_items")
      .delete()
      .eq("document_id", documentId)
      .eq("material_list_id", listId);
    await recomputeDocTotals(supabase, documentId);
    return;
  }

  const { data: existing } = await supabase
    .from("line_items")
    .select("id")
    .eq("document_id", documentId)
    .eq("material_list_id", listId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("line_items")
      .update({
        description: list.name || "Materials",
        qty: 1,
        unit_price: total,
        amount: total,
      })
      .eq("id", existing.id);
  } else {
    const { data: last } = await supabase
      .from("line_items")
      .select("position")
      .eq("document_id", documentId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    await supabase.from("line_items").insert({
      org_id: orgId,
      document_id: documentId,
      material_list_id: listId,
      description: list.name || "Materials",
      qty: 1,
      unit_price: total,
      amount: total,
      position: (last?.position ?? -1) + 1,
    });
  }

  await recomputeDocTotals(supabase, documentId);
}

async function recomputeDocTotals(supabase: DB, documentId: string) {
  const { data: lines } = await supabase
    .from("line_items")
    .select("amount")
    .eq("document_id", documentId);
  const subtotal = (lines ?? []).reduce((s, l) => s + (l.amount ?? 0), 0);
  const { data: doc } = await supabase
    .from("documents")
    .select("tax")
    .eq("id", documentId)
    .single();
  const tax = doc?.tax ?? 0;
  await supabase
    .from("documents")
    .update({ subtotal, total: subtotal + tax })
    .eq("id", documentId);
}
