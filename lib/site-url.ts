import { headers } from "next/headers";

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
