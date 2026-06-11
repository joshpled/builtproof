import { headers } from "next/headers";

// Constrain a post-auth `next` redirect to a same-origin path so a crafted link
// can't bounce the user to an attacker domain right after sign-in. Rejects
// protocol-relative (`//host`), backslash (`/\host`), and control-char bypasses
// (`/\t/host`, which proxies/browsers can normalize back to `//host`).
export function safeNextPath(raw: string | null, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  if (!/^\/[^/\\]/.test(raw)) return fallback; // one leading slash, not // or /\
  if (/[\x00-\x1f\x7f]/.test(raw)) return fallback; // no tab/newline/control chars
  return raw;
}

// The deployment's own origin, derived from the request — so links (OAuth, email,
// signing) come back to THIS environment (localhost, Vercel preview, or prod) instead
// of a static NEXT_PUBLIC_SITE_URL that's wrong on preview deployments.
// Server-only (reads next/headers).
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}
