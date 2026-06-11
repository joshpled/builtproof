"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isDemoSession } from "@/lib/demo";

export async function updateOrg(formData: FormData) {
  if (await isDemoSession()) redirect("/settings");
  const profile = await getProfile();
  if (!profile) throw new Error("Not signed in");
  const supabase = await createClient();

  const { error } = await supabase
    .from("orgs")
    .update({
      name: String(formData.get("name") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim() || null,
      phone: String(formData.get("phone") ?? "").trim() || null,
      email: String(formData.get("email") ?? "").trim() || null,
      materials_zip: String(formData.get("materials_zip") ?? "").trim() || null,
      hd_store_id: String(formData.get("hd_store_id") ?? "").trim() || null,
      lowes_store_id: String(formData.get("lowes_store_id") ?? "").trim() || null,
    })
    .eq("id", profile.org_id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings", "layout");
}
