# Whole-codebase review — 2026-06-10

Scope: ~7.5k lines (app/, components/, lib/, supabase/migrations/). Focus: security, efficiency, overall quality. Reviewer: Claude Code.

## Verdict

**Healthy codebase. No critical vulnerabilities found.** Security posture is notably above average for a solo project — strict RLS, SECURITY DEFINER RPCs with locked-down grants, signed httpOnly unlock cookies, server-side rate limiting, full CSP + HSTS. Findings below are hardening and polish, not emergencies.

Severity legend: 🔴 fix soon · 🟡 should fix · 🟢 nice-to-have

---

## Security

### 🟡 1. Document numbering has a race condition
`supabase/migrations/0001_init.sql:122` — `set_document_number()` does `select max(number)+1`. Two documents created in the same org concurrently can get the same number. Low probability for a solo handyman, but invoice numbers are legal/financial identifiers. Fix: use a per-org sequence table with `update ... returning`, or a unique constraint on `(org_id, number)` so a collision errors instead of silently duplicating.

### 🟡 2. `recordPayment` trusts client-sent `amount` with no upper bound
`app/(app)/documents/actions.ts:131` — validates `> 0` and finite, but no ceiling. A malformed/hostile client could record an absurd payment and flip a doc to `paid`. Authenticated + org-scoped, so blast radius is the user's own data, but worth clamping to a sane max (e.g. ≤ doc total + tolerance, or a hard cap).

### 🟢 3. Signing page leaks document existence via timing/response shape
`app/sign/[token]/page.tsx` returns distinct "not found" vs "already signed" vs valid states. Token is a UUID (unguessable), so this is minor, but an attacker with a leaked token learns signing status. Acceptable given UUID entropy + 30-day expiry; noting for completeness.

### 🟢 4. `createSignToken` uses static `NEXT_PUBLIC_SITE_URL`
`app/(app)/documents/actions.ts:267` — builds the share URL from the env var, while `app/auth/actions.ts:siteOrigin()` derives origin from request headers (correct on previews). On a Vercel preview deploy, signing links will point at the prod/configured URL, not the preview. Harmless in prod; confusing when testing on previews. Consider reusing the `siteOrigin()` pattern.

### 🟢 5. No CSRF defense beyond SameSite=lax
All mutations are Next server actions (POST) with `sameSite: "lax"` cookies — adequate for top-level navigations. If you ever add cross-origin embedding this needs revisiting. Fine today.

---

## Efficiency

### 🟡 6. Dashboard pulls full rows to count/sum in JS
`app/(app)/dashboard/page.tsx:21` — fetches all `jobs.status`, all `documents`, all `payments` then filters/reduces in Node. Fine at handyman scale (hundreds of rows); will degrade if an org accumulates thousands of payments. When it matters, push aggregation into a SQL view or RPC (`sum(amount)`, `count(*) filter (where ...)`). Not urgent.

### 🟢 7. `saveDocument` / `saveMaterialList` do delete-all-then-reinsert
`documents/actions.ts:66`, `materials/actions.ts:125` — simple and correct, but rewrites every line on each autosave (800ms debounce). At realistic line counts (<50) this is fine. Flagged only so it's a known tradeoff if autosave ever feels slow.

### 🟢 8. `saveMaterialList` re-queries `material_lists.document_id` twice
Lines 78 and 164 fetch the same `document_id` for the same `id`. Could hoist to one read. Trivial.

---

## Quality

### 🟡 9. Server-action error strings are hardcoded English — violates AGENTS.md i18n rule
`app/(app)/documents/actions.ts` (lines 54, 206, 209, 218, 219, 252), `materials/actions.ts:90,221`, `pin-actions.ts:19,34,49,65,66`. These are user-facing (`return { error: "..." }` surfaces in the UI) but bypass the dictionaries. AGENTS.md rule 1 says no hardcoded user-facing strings. Either route them through dictionaries or return error *codes* the client maps to `d.*`. Most consistent fix: return a key, translate client-side.

### 🟢 10. `getProfile()` is called per-action and re-queries every time
Every server action does `getProfile()` → `auth.getUser()` + a profiles join. Next dedupes within a single render via `cache()`, but server actions don't get that automatically. Consider wrapping `getProfile` in React `cache()` to dedupe within a request. Minor.

### 🟢 11. `proxy.ts` matcher runs middleware on the signing route
`proxy.ts:9` matcher excludes static assets but still runs `updateSession` on `/sign/*` (public). Harmless (it only redirects PROTECTED paths) but it does an unnecessary `auth.getUser()` round-trip on every public signing-page load. Add `/sign` to the matcher exclusions to skip it.

---

## What's done well (keep doing)

- **RLS is airtight** — every table has `using` + `with check` scoped to `auth_org_id()`; the helper is SECURITY DEFINER to dodge recursion. Textbook.
- **PIN system** — bcrypt server-side, table has RLS-on/no-policies/grants-revoked so PostgREST can't touch it, all access via DEFINER RPCs, 5-try/15-min lockout, lock-on-exhausting-attempt UX. Genuinely well thought through.
- **Unlock cookies** — HMAC-signed, user-bound, httpOnly, timing-safe compare, sliding TTL. The 7-day full-reauth backstop compensating for the Supabase free-plan limitation is a nice touch.
- **CSP** is real and tight (no blanket `unsafe-eval` in prod, `frame-ancestors 'none'`, scoped `connect-src`), plus HSTS preload, nosniff, DENY framing.
- **Signed-document immutability** enforced in both the action layer AND surfaced to the UI — defense in depth.
- **Input sanitation** — money clamped to non-negative finite, signature images validated for `data:image/png` + size cap both client and DB side.
- No `console.log`, no `as any`, no `@ts-ignore`, no `dangerouslySetInnerHTML`, no service-role key in app code.

---

## Suggested priority order

1. #9 i18n error strings (it's a stated project rule, will bite on the next feature).
2. #1 document numbering race (financial correctness).
3. #2 payment amount ceiling (cheap guard).
4. #6 dashboard aggregation — only when data grows.
5. Everything else: opportunistic.
