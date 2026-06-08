// Quick-unlock "app lock" state. Separate from the Supabase session: the session
// stays alive, this just records that the user has unlocked the screen recently.
//
// The unlock state is an HMAC-signed, user-bound, short-lived cookie (15-min sliding
// window kept alive by the heartbeat route while the user is active). It is httpOnly
// and unforgeable without PIN_UNLOCK_SECRET, so the client cannot fake "unlocked".
//
// Runs in the Node runtime only (server components, server actions, route handlers) —
// it imports next/headers + node:crypto and must never reach the client bundle.

import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

export const UNLOCK_COOKIE = "bp_unlock";
export const UNLOCK_TTL_SECONDS = 15 * 60; // 15-minute sliding idle window

function secret(): string {
  const s = process.env.PIN_UNLOCK_SECRET;
  if (!s) throw new Error("PIN_UNLOCK_SECRET is not set");
  return s;
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

/** Signed token bound to the user, expiring in ttlSeconds. */
function createToken(userId: string, ttlSeconds: number): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + ttlSeconds })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Signed unlock token (15-min sliding window). */
export function createUnlockToken(userId: string): string {
  return createToken(userId, UNLOCK_TTL_SECONDS);
}

/** True only if the token is well-formed, signature-valid, unexpired, and bound to userId. */
export function verifyUnlockToken(token: string | undefined, userId: string): boolean {
  if (!token) return false;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return false;

  const expected = sign(payload);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return sub === userId && typeof exp === "number" && exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

/** Read the unlock cookie and check it against the given user. */
export async function isUnlocked(userId: string): Promise<boolean> {
  const token = (await cookies()).get(UNLOCK_COOKIE)?.value;
  return verifyUnlockToken(token, userId);
}

/** Set/refresh the unlock cookie (sliding window). Server Action or Route Handler only. */
export async function setUnlockCookie(userId: string): Promise<void> {
  (await cookies()).set(UNLOCK_COOKIE, createUnlockToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: UNLOCK_TTL_SECONDS,
  });
}

/** Clear the unlock cookie (sign-out). Server Action or Route Handler only. */
export async function clearUnlockCookie(): Promise<void> {
  (await cookies()).delete(UNLOCK_COOKIE);
}

// ---- 7-day full-relogin backstop ----
// Supabase's server-side session time-box is a Pro-plan feature, so we enforce the
// agreed "force a fresh full sign-in every 7 days" backstop here. This cookie is set
// ONLY on a real full login (password / Google / email confirm) and is never refreshed
// by the heartbeat, so it lapses 7 days after the last full sign-in.
export const FULLAUTH_COOKIE = "bp_fullauth";
export const FULLAUTH_TTL_SECONDS = 7 * 24 * 60 * 60;

export async function setFullAuthCookie(userId: string): Promise<void> {
  (await cookies()).set(FULLAUTH_COOKIE, createToken(userId, FULLAUTH_TTL_SECONDS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: FULLAUTH_TTL_SECONDS,
  });
}

export async function isFullAuthValid(userId: string): Promise<boolean> {
  const token = (await cookies()).get(FULLAUTH_COOKIE)?.value;
  return verifyUnlockToken(token, userId);
}

export async function clearFullAuthCookie(): Promise<void> {
  (await cookies()).delete(FULLAUTH_COOKIE);
}
