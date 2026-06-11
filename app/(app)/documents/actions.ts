"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isDemoSession } from "@/lib/demo";
import { siteOrigin } from "@/lib/site-url";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import type { ActionError } from "@/lib/i18n/error-codes";
import type { DocType, DocStatus } from "@/lib/constants";

export type LineItemInput = {
  description: string;
  qty: number;
  unit_price: number; // cents
};

export async function createDocument(jobId: string, type: DocType) {
  if (await isDemoSession()) redirect(`/jobs/${jobId}`);
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  // New documents always default to English regardless of the UI language;
  // the sender switches per document when the customer needs Spanish.
  const { data, error } = await supabase
    .from("documents")
    .insert({ org_id: profile.org_id, job_id: jobId, type, status: "draft", lang: defaultLocale })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  // First proposal moves a lead forward — the only automatic job-status bump
  // (forward-only, guarded by the status filter; everything else stays manual).
  if (type === "proposal") {
    await supabase
      .from("jobs")
      .update({ status: "quoted" })
      .eq("id", jobId)
      .eq("status", "lead");
  }

  revalidatePath(`/jobs/${jobId}`);
  redirect(`/documents/${data.id}`);
}

export async function saveDocument(
  id: string,
  payload: {
    items: LineItemInput[];
    tax: number; // cents
    notes: string | null;
    due_date: string | null;
    status: DocStatus;
  }
) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (await isDemoSession()) return { error: "demoReadOnly" } satisfies ActionError;
  const supabase = await createClient();

  // Signed documents are locked — content can't change once there's a signature.
  const { data: locked } = await supabase
    .from("documents")
    .select("signed_at")
    .eq("id", id)
    .single();
  if (locked?.signed_at) {
    return { error: "documentLocked" } satisfies ActionError;
  }

  // Sanitize: clamp to non-negative finite numbers (defense beyond the UI).
  const num = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  const items = payload.items
    .map((i) => ({ description: i.description, qty: num(i.qty), unit_price: num(i.unit_price) }))
    .filter((i) => i.description.trim() || i.unit_price > 0);
  const tax = num(payload.tax);

  // Replace only the manually-edited lines. A line tagged with material_list_id
  // is the rolled-up "Materials" line owned by a materials list — leave it intact.
  await supabase.from("line_items").delete().eq("document_id", id).is("material_list_id", null);
  if (items.length) {
    const rows = items.map((i, idx) => ({
      org_id: profile.org_id,
      document_id: id,
      description: i.description,
      qty: i.qty,
      unit_price: i.unit_price,
      amount: Math.round(i.qty * i.unit_price),
      position: idx,
    }));
    const { error: liErr } = await supabase.from("line_items").insert(rows);
    if (liErr) throw new Error(liErr.message);
  }

  // Recompute subtotal across ALL lines (manual + any materials roll-up).
  const { data: allLines } = await supabase
    .from("line_items")
    .select("amount")
    .eq("document_id", id);
  const subtotal = (allLines ?? []).reduce((s, l) => s + (l.amount ?? 0), 0);
  const total = subtotal + tax;

  // Payments are authoritative: if recorded payments cover the total, the doc is
  // paid and a manual Save must not silently downgrade it. ('void' still wins.)
  const { data: pays } = await supabase
    .from("payments")
    .select("amount")
    .eq("document_id", id);
  const paid = (pays ?? []).reduce((s, p) => s + p.amount, 0);
  const status =
    payload.status !== "void" && total > 0 && paid >= total ? "paid" : payload.status;

  const { error: docErr } = await supabase
    .from("documents")
    .update({
      subtotal,
      tax,
      total,
      notes: payload.notes,
      due_date: payload.due_date,
      status,
    })
    .eq("id", id);
  if (docErr) throw new Error(docErr.message);

  revalidatePath(`/documents/${id}`);
  return { ok: true };
}

// Output language for PDFs/signing — switchable even after the doc is signed
// (it changes presentation, not content).
export async function setDocumentLang(id: string, lang: string) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (await isDemoSession()) return { error: "demoReadOnly" } satisfies ActionError;
  if (!isLocale(lang)) return { error: "unsupportedLanguage" } satisfies ActionError;
  const supabase = await createClient();

  const { error } = await supabase.from("documents").update({ lang }).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath(`/documents/${id}`);
  return { ok: true };
}

export async function recordPayment(formData: FormData) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const document_id = String(formData.get("document_id"));
  if (await isDemoSession()) redirect(`/documents/${document_id}`);
  const supabase = await createClient();

  const rawAmount = Number(formData.get("amount"));
  const method = String(formData.get("method"));

  // Defense-in-depth: silently ignore invalid input (the form also validates).
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) return;
  if (method !== "cash" && method !== "card") return;
  const amount = Math.round(rawAmount * 100);

  // Ownership: the document must belong to the caller's org (RLS-scoped read).
  const { data: ownedDoc } = await supabase
    .from("documents")
    .select("id, total")
    .eq("id", document_id)
    .single();
  if (!ownedDoc) return;

  // Sanity ceiling: a single payment can't exceed the document total plus a small
  // overpayment cushion (rounding, tip). Stops a malformed/hostile client from
  // recording an absurd amount and flipping the doc to "paid".
  const maxAmount = Math.max(ownedDoc.total, 0) + 100_00; // total + $100 cushion
  if (amount > maxAmount) return;

  const { error } = await supabase.from("payments").insert({
    org_id: profile.org_id,
    document_id,
    amount,
    method,
    status: "paid",
  });
  if (error) throw new Error(error.message);

  // Mark document paid if covered
  const doc = ownedDoc;
  const { data: pays } = await supabase
    .from("payments")
    .select("amount")
    .eq("document_id", document_id);
  const paid = (pays ?? []).reduce((s, p) => s + p.amount, 0);
  if (doc && paid >= doc.total) {
    await supabase.from("documents").update({ status: "paid" }).eq("id", document_id);
  }

  revalidatePath(`/documents/${document_id}`);
}

export async function deleteDocument(id: string, jobId: string) {
  if (await isDemoSession()) redirect(`/documents/${id}`);
  const supabase = await createClient();

  // Signed documents are legal records — never deletable (UI also hides the button).
  const { data: doc } = await supabase
    .from("documents")
    .select("signed_at")
    .eq("id", id)
    .single();
  if (doc?.signed_at) return;

  // Materials lists exist only to serve this document — remove them with it
  // (the FK is set-null, which would otherwise orphan the list).
  await supabase.from("material_lists").delete().eq("document_id", id);

  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/jobs/${jobId}`);
  redirect(`/jobs/${jobId}`);
}

// A document with no line items must not be sent or signed — there is nothing
// to agree to. PostgREST returns the `line_items(count)` aggregate as [{ count }].
function isEmptyDocument(lineItems: { count: number }[] | null): boolean {
  return (lineItems?.[0]?.count ?? 0) === 0;
}

// In-person signing — handyman's device, customer signs on screen.
export async function signInPerson(
  id: string,
  signerName: string,
  imageDataUrl: string
) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (await isDemoSession()) return { error: "demoReadOnly" } satisfies ActionError;
  if (!signerName.trim() || !imageDataUrl) {
    return { error: "nameSignatureRequired" } satisfies ActionError;
  }
  if (!imageDataUrl.startsWith("data:image/png") || imageDataUrl.length > 300000) {
    return { error: "invalidSignatureImage" } satisfies ActionError;
  }
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .select("id, status, signed_at, line_items(count)")
    .eq("id", id)
    .single();
  if (!doc) return { error: "documentNotFound" } satisfies ActionError;
  if (doc.signed_at) return { error: "alreadySigned" } satisfies ActionError;
  if (isEmptyDocument(doc.line_items)) {
    return { error: "emptyDocument" } satisfies ActionError;
  }

  const { error } = await supabase.from("signatures").insert({
    org_id: profile.org_id,
    document_id: id,
    signer_name: signerName.trim(),
    signature_image: imageDataUrl,
    method: "in_person",
  });
  if (error) return { error: "generic" } satisfies ActionError;

  const nextStatus =
    doc.status === "draft" || doc.status === "sent" ? "accepted" : doc.status;
  await supabase
    .from("documents")
    .update({ signed_at: new Date().toISOString(), status: nextStatus })
    .eq("id", id);

  revalidatePath(`/documents/${id}`);
  return { ok: true };
}

// Mint (or reuse) a tokenized remote-signing link.
export async function createSignToken(id: string) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (await isDemoSession()) return { error: "demoReadOnly" } satisfies ActionError;
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .select("sign_token, sign_token_expires_at, status, signed_at, line_items(count)")
    .eq("id", id)
    .single();
  if (!doc) return { error: "documentNotFound" } satisfies ActionError;
  if (doc.signed_at) return { error: "alreadySigned" } satisfies ActionError;
  if (isEmptyDocument(doc.line_items)) {
    return { error: "emptyDocument" } satisfies ActionError;
  }

  // Rotate expired tokens: re-sharing must always hand out a working link
  // (the old link is already dead, so rotation invalidates nothing).
  const expired =
    doc.sign_token_expires_at != null &&
    new Date(doc.sign_token_expires_at) < new Date();
  let token = doc.sign_token as string | null;
  if (!token || expired) {
    token = crypto.randomUUID();
    const nextStatus = doc.status === "draft" ? "sent" : doc.status;
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await supabase
      .from("documents")
      .update({ sign_token: token, status: nextStatus, sign_token_expires_at: expires })
      .eq("id", id);
    if (error) return { error: "generic" } satisfies ActionError;
    revalidatePath(`/documents/${id}`);
  }

  // Derive origin from the request so signing links work on previews, not just prod.
  const base = await siteOrigin();
  return { ok: true, url: `${base}/sign/${token}` };
}
