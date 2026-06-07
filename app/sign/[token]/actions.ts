"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export async function submitRemoteSignature(
  token: string,
  name: string,
  email: string,
  image: string
) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_signature", {
    p_token: token,
    p_name: name,
    p_email: email,
    p_image: image,
    p_ip: ip,
  });
  if (error) return { error: error.message };
  return { ok: true };
}
