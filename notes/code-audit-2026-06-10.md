# Whole-codebase audit — 2026-06-10

Scope: all app code (~7.5k lines TS/TSX) + SQL migrations. Focus: security, efficiency, overall quality.

## Verdict

Codebase is in good shape for its size. RLS is exemplary (every table org-scoped with `using` + `with check`), the PIN system is properly hardened (bcrypt, server-side lockout, HMAC-signed httpOnly cookies, timing-safe compare), and signing-token expiry is enforced in the database, not just the UI. The findings below are fixable in an afternoon; two are worth doing before the next feature.

## Security findings

### S1 — MEDIUM: Open redirect in OAuth callback
`app/auth/callback/route.ts:11,23` — the `next` query param is used unvalidated in `NextResponse.redirect(\`${origin}${next}\`)`. A crafted link like `/auth/callback?code=...&next=.evil.com` resolves to `https://yourdomain.com.evil.com` — an attacker-controlled domain — right after a successful sign-in (prime phishing moment).

**Fix:** accept only relative paths:
```ts
const raw = searchParams.get("next") ?? "/dashboard";
const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
```

### S2 — MEDIUM: Cross-tenant customer leak via signing RPC (chained)
`app/(app)/jobs/actions.ts` accepts `customer_id` from the form with no check that the customer belongs to the caller's org (jobs RLS only checks the job's own `org_id`). Alone that's harmless — RLS hides the foreign customer on every normal read. But `get_document_for_signing` (migration 0005) is SECURITY DEFINER and joins `customers` with RLS bypassed. Chain: malicious authenticated user sets a foreign customer UUID on a job → creates a document → mints a sign link → the public signing page renders the foreign customer's name/address/phone/email.

Requires knowing a victim customer UUID (unguessable in practice), so severity is medium-low — but it's a one-line fix at the strongest layer.

**Fix (pick one, DB-level preferred):**
- In `get_document_for_signing` / `record_signature`, add `and c.org_id = d.org_id` to the join.
- And/or in `createJob`/`updateJob`, verify the customer via an RLS-scoped select before insert.

### S3 — LOW: `/materials` missing from middleware PROTECTED list
`lib/supabase/middleware.ts:4` — `PROTECTED` covers dashboard/customers/jobs/documents/settings but not `/materials`. Not a hole — `app/(app)/layout.tsx` enforces auth, the 7-day backstop, MFA, and the PIN gate for all app routes — but middleware is the defense-in-depth layer and the list silently drifted when materials shipped. Add `"/materials"`.

### S4 — LOW: Concurrent remote signatures can double