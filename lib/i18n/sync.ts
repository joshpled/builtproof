import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "./config";

/**
 * Restore the user's saved UI language on sign-in so a fresh browser/device
 * comes up in their language. Callable from server actions and route handlers
 * (the only places Next allows cookie writes).
 */
export async function syncLocaleFromProfile(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("preferred_language")
    .eq("id", userId)
    .single();
  const lang = data?.preferred_language;
  if (isLocale(lang)) {
    (await cookies()).set(LOCALE_COOKIE, lang, {
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
      sameSite: "lax",
    });
  }
}
