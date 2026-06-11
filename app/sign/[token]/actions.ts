"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { ErrorCode } from "@/lib/i18n/error-codes";

// Map the DB function's raised messages to localizable error codes. The public
// signing page renders in the document's language, so it can't show raw English.
function codeForDbError(message: string): ErrorCode {
  if (message.includes("demo read-only")) return "demoReadOnly";
  if (message.includes("expired")) return "linkExpired";
  if (message.includes("invalid token")) return "invalidLink";
  if (message.includes("already signed")) return "alreadySigned";
  if (message.includes("empty document")) return "emptyDocument";
  if (message.includes("name required")) return "nameSignatureRequired";
  if (message.includes("signature image")) return "invalidSignatureImage";
  return "generic";
}

export async function submitRemoteSignature(
  token: string,
  name: string,
  email: string,
  image: string
): Promise<{ ok: true } | { error: ErrorCode }> {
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
  if (error) return { error: codeForDbError(error.message) };
  return { ok: true };
}
