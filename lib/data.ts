import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Org = {
  id: string;
  name: string;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  stripe_account_id: string | null;
  materials_zip: string | null;
  hd_store_id: string | null;
  lowes_store_id: string | null;
};

export type Profile = {
  id: string;
  org_id: string;
  full_name: string | null;
  role: "owner" | "member";
  preferred_language: string;
  preferred_theme: string | null;
  orgs: Org;
};

/**
 * Current user's profile joined with their org. Null if not signed in.
 * Wrapped in React `cache()` so repeated calls within one request/render (layout +
 * page + each server action) dedupe to a single auth + profiles round-trip.
 */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, org_id, full_name, role, preferred_language, preferred_theme, orgs(*)")
    .eq("id", user.id)
    .single();

  return (data as unknown as Profile) ?? null;
});
