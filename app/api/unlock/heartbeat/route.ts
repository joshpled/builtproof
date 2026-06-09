import { createClient } from "@/lib/supabase/server";
import { isUnlocked, setUnlockCookie } from "@/lib/pin-lock";

// Slides the unlock window forward while the user is active. Only refreshes if the
// session is valid AND still unlocked — it can't resurrect a lapsed lock.
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });
  if (!(await isUnlocked(user.id))) return new Response(null, { status: 401 });

  await setUnlockCookie(user.id);
  return new Response(null, { status: 204 });
}
