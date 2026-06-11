"use server";

import { createClient } from "@/lib/supabase/server";
import { isDemoSession } from "@/lib/demo";
import { setUnlockCookie, clearUnlockCookie } from "@/lib/pin-lock";
import type { ErrorCode } from "@/lib/i18n/error-codes";

export type PinResult = {
  ok?: true;
  error?: ErrorCode;
  attemptsLeft?: number;
  lockedUntil?: string;
};

/** Set or change the quick-unlock PIN. Setting it implies you're present → start unlocked. */
export async function setPin(pin: string): Promise<PinResult> {
  if (await isDemoSession()) return { error: "demoReadOnly" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "notSignedIn" };

  const { error } = await supabase.rpc("set_user_pin", { p_pin: pin });
  if (error) return { error: error.message.includes("4-8 digits") ? "pinDigits" : "generic" };

  await setUnlockCookie(user.id);
  return { ok: true };
}

/** Turn off the PIN entirely. */
export async function clearPin(): Promise<PinResult> {
  if (await isDemoSession()) return { error: "demoReadOnly" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "notSignedIn" };

  const { error } = await supabase.rpc("clear_user_pin");
  if (error) return { error: "generic" };

  await clearUnlockCookie();
  return { ok: true };
}

/** Verify a PIN to unlock the app. Rate-limiting + lockout live in the DB function. */
export async function unlockWithPin(pin: string): Promise<PinResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "sessionExpired" };

  const { data, error } = await supabase.rpc("verify_user_pin", { p_pin: pin });
  if (error) return { error: "generic" };

  const res = data as {
    ok: boolean;
    no_pin?: boolean;
    locked_until?: string;
    attempts_left?: number;
  };

  if (res.ok || res.no_pin) {
    await setUnlockCookie(user.id);
    return { ok: true };
  }
  // The client renders lockout/attempts from these fields (localized); `error` is only
  // a fallback for the no-field case, so generic is fine here.
  if (res.locked_until) return { error: "generic", lockedUntil: res.locked_until };
  return { error: "generic", attemptsLeft: res.attempts_left };
}
