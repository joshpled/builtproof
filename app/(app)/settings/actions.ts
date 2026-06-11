"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isDemoSession } from "@/lib/demo";
import { PREF_COOKIE_OPTS } from "@/lib/prefs";
import { isTheme, THEME_COOKIE } from "@/lib/theme";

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

/* Switch UI theme: cookie always; profile too when signed in. Mirrors
   setLocale in lib/i18n/actions.ts. For the demo account the profile write is
   a silent no-op (restrictive RLS), so the cookie still flips this session. */
export async function setTheme(formData: FormData) {
  const theme = formData.get("theme");
  if (!isTheme(theme)) return;

  (await cookies()).set(THEME_COOKIE, theme, PREF_COOKIE_OPTS);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase
      .from("profiles")
      .update({ preferred_theme: theme })
      .eq("id", user.id);
  }

  revalidatePath("/", "layout");
}
