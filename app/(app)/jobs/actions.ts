"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isDemoSession } from "@/lib/demo";
import type { JobStatus } from "@/lib/constants";

function fields(formData: FormData) {
  return {
    customer_id: String(formData.get("customer_id")),
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim() || null,
    status: (String(formData.get("status") || "lead") as JobStatus),
    scheduled_date: String(formData.get("scheduled_date") ?? "") || null,
  };
}

// RLS hides other orgs' customers, so a visible row proves org ownership. Without
// this, a forged customer_id only surfaces via the SECURITY DEFINER signing RPC.
async function assertCustomerInOrg(
  supabase: Awaited<ReturnType<typeof createClient>>,
  customerId: string
) {
  const { data } = await supabase
    .from("customers")
    .select("id")
    .eq("id", customerId)
    .maybeSingle();
  if (!data) throw new Error("Invalid customer");
}

export async function createJob(formData: FormData) {
  if (await isDemoSession()) redirect("/jobs");
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();
  const job = fields(formData);
  await assertCustomerInOrg(supabase, job.customer_id);

  const { data, error } = await supabase
    .from("jobs")
    .insert({ org_id: profile.org_id, ...job })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  revalidatePath("/jobs");
  redirect(`/jobs/${data.id}`);
}

export async function updateJob(id: string, formData: FormData) {
  if (await isDemoSession()) redirect(`/jobs/${id}`);
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();
  const job = fields(formData);
  await assertCustomerInOrg(supabase, job.customer_id);
  // Scope the write to the caller's org as defense-in-depth alongside RLS.
  const { error } = await supabase
    .from("jobs")
    .update(job)
    .eq("id", id)
    .eq("org_id", profile.org_id);
  if (error) throw new Error(error.message);

  revalidatePath(`/jobs/${id}`);
  redirect(`/jobs/${id}`);
}

export async function updateJobStatus(id: string, status: JobStatus) {
  if (await isDemoSession()) redirect(`/jobs/${id}`);
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/jobs/${id}`);
  revalidatePath("/jobs");
}

export async function deleteJob(id: string) {
  if (await isDemoSession()) redirect(`/jobs/${id}`);
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/jobs");
  redirect("/jobs");
}
