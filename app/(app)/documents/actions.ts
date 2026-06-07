"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import type { DocType, DocStatus } from "@/lib/constants";

export type LineItemInput = {
  description: string;
  qty: number;
  unit_price: number; // cents
};

export async function createDocument(jobId: string, type: DocType) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("documents")
    .insert({ org_id: profile.org_id, job_id: jobId, type, status: "draft" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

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
  const supabase = await createClient();

  // Signed documents are locked — content can't change once there's a signature.
  const { data: locked } = await supabase
    .from("documents")
    .select("signed_at")
    .eq("id", id)
    .single();
  if (locked?.signed_at) {
    return { error: "This document is signed and can no longer be edited." };
  }

  const items = payload.items.filter((i) => i.description.trim() || i.unit_price > 0);
  const subtotal = items.reduce((s, i) => s + Math.round(i.qty * i.unit_price), 0);
  const total = subtotal + payload.tax;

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
      tax: payload.tax,
      total,
      notes: payload.notes,
      due_date: payload.due_date,
      status,
    })
    .eq("id", id);
  if (docErr) throw new Error(docErr.message);

  // Replace line items
  await supabase.from("line_items").delete().eq("document_id", id);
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

  revalidatePath(`/documents/${id}`);
  return { ok: true };
}

export async function recordPayment(formData: FormData) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  const document_id = String(formData.get("document_id"));
  const amount = Math.round(Number(formData.get("amount")) * 100);
  const method = String(formData.get("method")) as "cash" | "card";

  const { error } = await supabase.from("payments").insert({
    org_id: profile.org_id,
    document_id,
    amount,
    method,
    status: "paid",
  });
  if (error) throw new Error(error.message);

  // Mark document paid if covered
  const { data: doc } = await supabase
    .from("documents")
    .select("total")
    .eq("id", document_id)
    .single();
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
  const supabase = await createClient();
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/jobs/${jobId}`);
  redirect(`/jobs/${jobId}`);
}

// In-person signing — handyman's device, customer signs on screen.
export async function signInPerson(
  id: string,
  signerName: string,
  imageDataUrl: string
) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (!signerName.trim() || !imageDataUrl) {
    return { error: "Name and signature are required." };
  }
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .select("id, status, signed_at")
    .eq("id", id)
    .single();
  if (!doc) return { error: "Document not found." };
  if (doc.signed_at) return { error: "Already signed." };

  const { error } = await supabase.from("signatures").insert({
    org_id: profile.org_id,
    document_id: id,
    signer_name: signerName.trim(),
    signature_image: imageDataUrl,
    method: "in_person",
  });
  if (error) return { error: error.message };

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
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .select("sign_token, status, signed_at")
    .eq("id", id)
    .single();
  if (!doc) return { error: "Document not found." };

  let token = doc.sign_token as string | null;
  if (!token) {
    token = crypto.randomUUID();
    const nextStatus = doc.status === "draft" ? "sent" : doc.status;
    const { error } = await supabase
      .from("documents")
      .update({ sign_token: token, status: nextStatus })
      .eq("id", id);
    if (error) return { error: error.message };
    revalidatePath(`/documents/${id}`);
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return { ok: true, url: `${base}/sign/${token}` };
}
