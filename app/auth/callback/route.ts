import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { setUnlockCookie, setFullAuthCookie } from "@/lib/pin-lock";
import { syncLocaleFromProfile } from "@/lib/i18n/sync";
import { safeNextPath } from "@/lib/site-url";

// Supabase (PKCE flow via @supabase/ssr) sends the confirmation email link
// through its verify endpoint, which redirects here with a `code` to exchange.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Fresh OAuth / email sign-in: count as "unlocked" and reset the 7-day backstop.
      if (data.user) {
        await setUnlockCookie(data.user.id);
        await setFullAuthCookie(data.user.id);
        await syncLocaleFromProfile(data.user.id);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=confirm`);
}
