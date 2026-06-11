/* The shared read-only demo account. The email is the identity key everywhere:
   this app-layer guard, the seed script, and the restrictive RLS policies in
   supabase/migrations/0013_demo_read_only.sql all reference it — change them
   together. */
export const DEMO_EMAIL = "demo@builtproof.test";

export function demoEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_ENABLED === "true";
}

export function isDemoEmail(email: string | null | undefined): boolean {
  return (email ?? "").trim().toLowerCase() === DEMO_EMAIL;
}

/* App-layer write guard for demo sessions — the friendly UX layer. The
   authoritative block is the restrictive RLS policy keyed on the JWT email
   (plus the in-function check for the SECURITY DEFINER signing RPC), so
   reading the session email from the cookie here is fine: spoofing it past
   this check buys nothing that a free signup doesn't already grant. */
export async function isDemoSession(): Promise<boolean> {
  // Dynamic import keeps this module's top level free of next/headers so the
  // pure helpers above stay unit-testable in Vitest's node environment.
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  return isDemoEmail(data.session?.user.email);
}
