import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { isTheme, THEME_COOKIE } from "@/lib/theme";

/* User-preference cookies (language, theme): one policy for every writer so
   the attributes can't drift between the login sync and the settings toggles. */
export const PREF_COOKIE_OPTS = {
  maxAge: 60 * 60 * 24 * 365,
  path: "/",
  sameSite: "lax",
} as const;

/**
 * Restore the user's saved UI preferences (language + theme) on sign-in so a
 * fresh browser/device comes up the way they left it. Callable from server
 * actions and route handlers (the only places Next allows cookie writes).
 */
export async function syncPrefsFromProfile(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("preferred_language, preferred_theme")
    .eq("id", userId)
    .single();
  const jar = await cookies();
  if (isLocale(data?.preferred_language)) {
    jar.set(LOCALE_COOKIE, data.preferred_language, PREF_COOKIE_OPTS);
  }
  if (isTheme(data?.preferred_theme)) {
    jar.set(THEME_COOKIE, data.preferred_theme, PREF_COOKIE_OPTS);
  } else {
    // No saved theme → drop any leftover cookie (e.g. from another user of
    // this browser) so this account gets the documented dark default.
    jar.delete(THEME_COOKIE);
  }
}
