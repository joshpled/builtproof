"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { PREF_COOKIE_OPTS } from "@/lib/prefs";
import { isLocale, LOCALE_COOKIE } from "./config";

/** Switch UI language: cookie always; profile too when signed in. */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;

  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, PREF_COOKIE_OPTS);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase
      .from("profiles")
      .update({ preferred_language: locale })
      .eq("id", user.id);
  }

  revalidatePath("/", "layout");
}
