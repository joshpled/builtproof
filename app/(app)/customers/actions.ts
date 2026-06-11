"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isDemoSession } from "@/lib/demo";

function fields(formData: FormData) {
  return {
    name: String(formData.get("name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    address: String(formData.get("address") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };
}

export async function createCustomer(formData: FormData) {
  if (await isDemoSession()) redirect("/customers");
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("customers")
    .insert({ org_id: profile.org_id, ...fields(formData) })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  revalidatePath("/customers");
  redirect(`/customers/${data.id}`);
}

export async function updateCustomer(id: string, formData: FormData) {
  if (await isDemoSession()) redirect(`/customers/${id}`);
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update(fields(formData))
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/customers/${id}`);
  redirect(`/customers/${id}`);
}

export async function deleteCustomer(id: string) {
  if (await isDemoSession()) redirect(`/customers/${id}`);
  const supabase = await createClient();
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/customers");
  redirect("/customers");
}
