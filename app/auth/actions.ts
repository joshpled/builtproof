"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { syncLocaleFromProfile } from "@/lib/i18n/sync";
import {
  setUnlockCookie,
  clearUnlockCookie,
  setFullAuthCookie,
  clearFullAuthCookie,
} from "@/lib/pin-lock";

export type FormState = { error?: string; ok?: string } | null;

// The deployment's own origin, derived from the request — so OAuth/email links
// come back to THIS environment (localhost, Vercel preview, or prod) instead of a
// static NEXT_PUBLIC_SITE_URL that's wrong on preview deployments.
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  // A full sign-in counts as "unlocked" (skip the PIN) and resets the 7-day backstop.
  if (data.user) {
    await setUnlockCookie(data.user.id);
    await setFullAuthCookie(data.user.id);
    await syncLocaleFromProfile(data.user.id);
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const company_name = String(formData.get("company_name") ?? "");
  const full_name = String(formData.get("full_name") ?? "");
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { company_name, full_name },
      emailRedirectTo: `${await siteOrigin()}/auth/callback`,
    },
  });
  if (error) return { error: error.message };

  // Email confirmation OFF → session exists, go straight in.
  if (data.session) {
    await setUnlockCookie(data.session.user.id);
    await setFullAuthCookie(data.session.user.id);
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }
  // Email confirmation ON → tell user to check inbox.
  return { ok: "Check your email to confirm your account, then sign in." };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- useActionState passes (prevState, formData); we need neither.
export async function signInWithGoogle(_prev: FormState, _formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteOrigin()}/auth/callback?next=/dashboard` },
  });
  if (error) return { error: error.message };
  if (data.url) redirect(data.url); // server-side OAuth returns the URL to send the user to
  return null;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await clearUnlockCookie();
  await clearFullAuthCookie();
  revalidatePath("/", "layout");
  redirect("/login");
}
