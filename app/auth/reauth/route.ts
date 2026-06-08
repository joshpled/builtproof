import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { clearUnlockCookie, clearFullAuthCookie } from "@/lib/pin-lock";

// 7-day backstop: force a fresh full sign-in even if the Supabase session is still
// technically valid. (The free plan has no server-side session time-box, so the
// (app) layout sends lapsed sessions here.)
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await clearUnlockCookie();
  await clearFullAuthCookie();
  return NextResponse.redirect(new URL("/login?reason=expired", request.url));
}
