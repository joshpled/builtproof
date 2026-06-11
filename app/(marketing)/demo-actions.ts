"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demoEnabled } from "@/lib/demo";
import { setFullAuthCookie, setUnlockCookie } from "@/lib/pin-lock";

/* One-click sign-in to the shared read-only demo account. Mirrors signIn()'s
   post-login cookie steps but deliberately skips syncPrefsFromProfile — the
   visitor keeps the marketing-site language they were browsing in (and the
   default dark theme) instead of inheriting the demo profile's preferences. */
export async function startDemo() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!demoEnabled() || !email || !password) redirect("/signup");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) redirect("/signup");

  await setUnlockCookie(data.user.id);
  await setFullAuthCookie(data.user.id);
  revalidatePath("/", "layout");
  redirect("/dashboard");
}
