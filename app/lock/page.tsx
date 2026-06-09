import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUnlocked } from "@/lib/pin-lock";
import { PinLock } from "@/components/pin-lock";

// Lives outside the (app) group so the PIN gate in that layout can redirect here
// without looping. The session is still valid here — we only gate the screen.
export default async function LockPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: hasPin } = await supabase.rpc("has_user_pin");
  if (!hasPin) redirect("/dashboard");
  if (await isUnlocked(user.id)) redirect("/dashboard");

  return <PinLock />;
}
