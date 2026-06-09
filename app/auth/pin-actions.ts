"use server";

import { createClient } from "@/lib/supabase/server";
import { setUnlockCookie, clearUnlockCookie } from "@/lib/pin-lock";

export type PinResult = {
  ok?: true;
  error?: string;
  attemptsLeft?: number;
  lockedUntil?: string;
};

/** Set or change the quick-unlock PIN. Setting it implies you're present → start unlocked. */
export async function setPin(pin: string): Promise<PinResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You're not signed in." };

  const { error } = await supabase.rpc("set_user_pin", { p_pin: pin });
  if (error) return { error: humanize(error.message) };

  await setUnlockCookie(user.id);
  return { ok: true };
}

/** Turn off the PIN entirely. */
export async function clearPin(): Promise<PinResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You're not signed in." };

  const { error } = await supabase.rpc("clear_user_pin");
  if (error) return { error: error.message };

  await clearUnlockCookie();
  return { ok: true };
}

/** Verify a PIN to unlock the app. Rate-limiting + lockout live in the DB function. */
export async function unlockWithPin(pin: string): Promise<PinResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired — please sign in." };

  const { data, error } = await supabase.rpc("verify_user_pin", { p_pin: pin });
  if (error) return { error: error.message };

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
  if (res.locked_until) return { error: "Too many attempts.", lockedUntil: res.locked_until };
  return { error: "Wrong PIN.", attemptsLeft: res.attempts_left };
}

function humanize(msg: string): string {
  if (msg.includes("4-8 digits")) return "PIN must be 4 to 8 digits.";
  return msg;
}
