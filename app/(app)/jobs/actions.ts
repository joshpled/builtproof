"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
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

export async function createJob(formData: FormData) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("jobs")
    .insert({ org_id: profile.org_id, ...fields(formData) })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  revalidatePath("/jobs");
  redirect(`/jobs/${data.id}`);
}

export async function updateJob(id: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update(fields(formData)).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/jobs/${id}`);
  redirect(`/jobs/${id}`);
}

export async function updateJobStatus(id: string, status: JobStatus) {
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/jobs/${id}`);
  revalidatePath("/jobs");
}

export async function deleteJob(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/jobs");
  redirect("/jobs");
}
