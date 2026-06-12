# Risk Register — Architectural Bets and What Breaks If They're Wrong

_Written 2026-06-12 (main @ `9745bdf`). Companion to [architecture.md](architecture.md). Each entry: the decision, the bet it makes, the failure mode if the bet is wrong, and the cheapest hardening direction. Items 2, 6, and the `saveDocument` guards were verified against source while writing this; nothing here is speculation about code that wasn't read._

## Summary

| # | Decision | Severity if wrong | Likelihood | Failure type |
|---|---|---|---|---|
| 1 | RLS is the only tenant wall | Catastrophic | Low, rises with every migration | Cross-tenant data leak |
| 2 | "Signed = locked" is app-layer only; no signed snapshot | High | Medium | Legal/evidentiary integrity |
| 3 | Anonymous SECURITY DEFINER RPCs evolve by copy-paste | Catastrophic | Medium (already happened once) | PII leak / forged signatures |
| 4 | One shared Supabase (prod + dev + e2e + previews) | High | Medium | Production data loss |
| 5 | Demo wall = per-table restrictive policies | Medium | Medium (maintenance trap) | Public writes to prod |
| 6 | Hand-rolled PIN/unlock crypto | Medium | Low | Fleet-wide lockout (outage) |
| 7 | Client-side-only PDF generation | Medium | Medium | Customer can't get PDF; wider XSS surface |
| 8 | Route protection lists drift | Low–Medium | Medium | Defense-in-depth erosion |
| 9 | Autosave is the only save | Medium | Medium | Silent lost edits |
| 10 | Honor-system i18n edges | Low | Low | Untranslated UI / signing-page crash |
| 11 | Bleeding-edge framework surface | Low | High (churn) | Upgrade breakage, not prod incidents |

---

## 1. RLS is the only tenant wall

**Decision.** App queries generally do not filter by `org_id`; tenant isolation is delegated entirely to Postgres Row Level Security keyed on `auth_org_id()` (see `supabase/migrations/0001_init.sql`).

**The bet.** Every table, forever, has RLS enabled with a correctly written policy.

**If wrong.** One new table missing `enable row level security`, or one policy with a subtle mistake, and Company A reads Company B's customers and financials. The app layer would render the leaked rows without noticing — there is no second filter to catch it. This is the company-ending failure mode.

**Compounding factor.** The demo wall (#5) doubles the per-table policy surface: each new table needs both an org policy and a demo-deny policy.

**Hardening direction.** A migration checklist (or a CI check that queries `pg_tables`/`pg_policies` and fails when a public table lacks RLS or expected policies). Supabase's `get_advisors` lint also flags RLS-disabled tables — could be run after every migration.

## 2. "Signed document = locked" is enforced only in the app layer

**Decision.** `saveDocument` in `app/(app)/documents/actions.ts` refuses to edit a signed document (returns `documentLocked` when `signed_at` is set — verified in source). Totals are also recomputed server-side, and payments are authoritative for `paid` status. The action layer is solid.

**The bet.** All writes go through the action layer.

**If wrong.** The RLS policies (`documents_rw`, `line_items_rw`, both `FOR ALL`) still permit the org's own authenticated user to rewrite line items on a signed document — e.g. from the browser console with their own JWT, calling PostgREST directly and bypassing the action guard entirely. Separately, `documents.pdf_url` is unused (verified: zero references in `app/`, `components/`, `lib/`), so **no snapshot of the signed content exists** — the signed proposal is reconstructed from live rows on every render. In a payment dispute ("I signed for $800, this invoice says $1,200"), the database cannot prove the content didn't change after signing. The signature image is preserved; the thing it endorsed is not.

**Hardening direction.** Two independent pieces, either alone is an improvement:
1. A DB trigger on `documents` / `line_items` rejecting content writes when the parent document's `signed_at` is set — moves the invariant into the same layer that holds every other security rule here.
2. Snapshot at signing: inside `record_signature`, persist the rendered totals + line items (JSON or hash) alongside the signature row.

## 3. Anonymous SECURITY DEFINER doors evolve by whole-body copy-paste

**Decision.** `get_document_for_signing(token)` and `record_signature(...)` run as SECURITY DEFINER (bypassing RLS) and are executable by `anon` — they are the public signing pages' only data path, by design.

**The bet.** Every future edit to these functions preserves every guard: token match, expiry, already-signed, empty-document, demo-deny, and the correct joins.

**If wrong.** Anonymous PII reads (customer names, addresses, amounts) or forged/duplicated signatures. Token guessing is not the realistic vector (UUIDv4 + 30-day expiry); body regression is.

**Evidence this is a live risk.** The functions have been re-created wholesale in migrations 0003 → 0005 → 0008 → 0011 → 0012 → 0013, and `0012_signing_rpc_org_join.sql` exists precisely because one of those copies introduced a bad org join. The pattern has already bitten once.

**Hardening direction.** An e2e or pgTAP-style test pinning the contract: expired token → refused; wrong token → refused; signed doc → refused; demo doc → write refused; valid token → exactly this JSON shape. Then any future copy-paste regression fails CI instead of shipping.

## 4. One shared Supabase instance for prod, dev, e2e, and previews

**Decision.** Cost- and simplicity-driven (documented in project memory / workflow): local `npm run dev`, Playwright e2e, Vercel previews, and production all point at the same Supabase project. Test isolation relies on the dedicated `e2e@builtproof.test` account being RLS-confined; migration safety relies on the "additive only" discipline.

**The bet.** RLS confinement holds (see #1), nobody fat-fingers a local script against prod data, and no migration ever needs a rehearsal environment.

**If wrong.** A local mistake or flaky e2e mutates real customer data with no staging buffer; a destructive migration lands on prod untested. Recovery depends on Supabase backups.

**Hardening direction.** When the app has real paying users: a second Supabase project (or Supabase branching) for dev/e2e. Until then, this is an accepted trade-off — listed here so it's a conscious one.

## 5. Demo account = real prod credentials walled by restrictive policies

**Decision.** The live demo is a real auth user (`demo@builtproof.test`) on the production database. Writes are blocked by restrictive RLS policies keyed on the JWT email (`0013_demo_read_only.sql` + `is_demo_user()`); the app-layer `isDemoSession()` checks are explicitly just for friendly error messages.

**The bet.** Every future table (and storage bucket) gets its demo-deny policy added by hand.

**If wrong.** Anonymous internet visitors — anyone clicking "Try the demo" — write to the production database through the shared demo session: vandalized demo data (seen by every subsequent visitor), garbage rows in prod tables. Not a cross-tenant leak (org scoping still applies), but public-facing embarrassment with a reseed (`scripts/seed-demo.sql`) as the cleanup.

**Hardening direction.** Same CI policy-audit as #1 — assert every public table carries a demo-restrictive policy. Alternatively a single restrictive policy generated per-schema rather than per-table copies.

## 6. Hand-rolled lock-screen crypto (`lib/pin-lock.ts`)

**Decision.** The PIN lock layer mints its own signed browser tokens instead of using a session product: HMAC-SHA256 over `userId:expiry` with `PIN_UNLOCK_SECRET`, 15-minute sliding unlock cookie + 7-day full-auth backstop cookie. PIN hashes and brute-force lockout live in Postgres (`0007_pin_unlock.sql`).

**Verified.** Length check + `timingSafeEqual` for comparison, HMAC via `node:crypto` — the implementation is sound. This entry is *not* a "the crypto is weak" flag.

**The bet.** `PIN_UNLOCK_SECRET` is set, identical, and stable across every environment that mints or verifies tokens (local, previews, prod, CI e2e).

**If wrong.** Missing or rotated secret invalidates every outstanding unlock/full-auth cookie at once: fleet-wide reauth/lock loops, and since `signIn` itself mints tokens, a missing secret in a new environment breaks login outright. Failure mode is an outage, not a breach. Note the secret is already a required CI secret (`.github/workflows/ci.yml`), which is how an e2e environment quietly inherits this dependency.

**Hardening direction.** Fail fast and loud: a startup assertion (or at minimum a clear thrown error message) when the secret is absent, so the failure is a build/boot error instead of a mysterious redirect loop.

## 7. PDFs render only in the browser (@react-pdf)

**Decision.** No server PDF pipeline. Proposals, invoices, materials lists, and pickup lists are generated client-side via dynamically imported `@react-pdf/renderer` — including on the public signing page, i.e. on whatever phone the *customer* owns.

**The bet.** Yoga's WASM engine + blob workers run acceptably on arbitrary, possibly old/cheap devices.

**Costs already paid.** Permanent CSP carve-outs in `next.config.ts` (`wasm-unsafe-eval`, `worker-src blob:`, `connect-src data:`) that widen the XSS surface for the entire app, traded for keeping PDF generation off the server.

**If wrong.** A customer on an old Android/iOS can't download the document they signed, and there is no server fallback. Combined with #2 (no stored snapshot), there is then *no* artifact of the signed agreement obtainable after the fact.

**Hardening direction.** If field reports show failures: a server-side render fallback for the signing page only (one route, one template), or store the generated PDF at signing time — which would also solve half of #2.

## 8. Route-protection lists drift

**Decision.** Middleware (`proxy.ts` + `lib/supabase/middleware.ts`) protects a hardcoded prefix list — `/dashboard`, `/customers`, `/jobs`, `/documents`, `/settings` — and skips `/sign/*` via a matcher regex.

**Current state.** `/materials` is already absent from the `PROTECTED` list. It's still safe in practice: the `(app)/layout.tsx` guard chain (`getProfile` → `/login`) plus RLS cover it. But that means unlisted routes run on two of three defense layers, and only one (RLS) if the layout guard is ever refactored.

**If wrong.** For unlisted routes: no early redirect and no proactive session refresh (stale-session weirdness, content flashes). For a botched matcher regex: either customers get auth-bounced off the signing page, or protected pages stop refreshing sessions.

**Hardening direction.** Invert the list (protect-by-default inside `(app)`, allowlist public routes), or add a comment-pinned test asserting the list matches the `(app)` route groups.

## 9. Autosave is the only save

**Decision.** Both big editors (`document-editor.tsx`, `material-list-editor.tsx`) persist exclusively through `lib/use-autosave.ts`: 800 ms debounce, in-flight coalescing, flush on tab-hide. No explicit save button.

**The bet.** Browser visibility/pagehide events fire reliably — historically flaky on iOS Safari, which is exactly what a handyman in a driveway is holding.

**If wrong.** Silently lost edits for non-technical users who won't notice the `SaveStatusBadge`. Worst version: customer-facing numbers differ from what the user believes they entered.

**Hardening direction.** Keep autosave, add `sendBeacon`-style flush or a localStorage draft buffer restored on next open. Cheap insurance against the worst version.

## 10. Honor-system edges of the i18n system

**Decision A.** `react/jsx-no-literals` is a **warning**, not an error (`eslint.config.mjs`) — hardcoded English can technically ship if warnings are ignored. AGENTS.md makes warnings-in-changed-files a to-do by convention.

**Decision B.** `documents.lang` / `profiles.preferred_language` are unconstrained `text` columns (`0008_i18n.sql`, deliberate: adding a language is code-only). A bad value reaching `dictionaries[lang]` yields `undefined` and crashes — and the page that renders in the document's language is the public signing page, the one screen customers see.

**If wrong.** A: Spanish users see English fragments — brand damage for the app's core differentiator. B: signing page crash for one document.

**Mitigations already in place.** Compiler-enforced dictionary parity + `parity.test.ts`; all writes go through app code that validates against the `Locale` union. Residual risk is low; listed for completeness.

**Hardening direction.** Promote `jsx-no-literals` to `error` once the allowlist is stable; a one-line `isLocale` fallback where document `lang` is read.

## 11. Bleeding-edge framework surface

**Decision.** Next.js 16 (breaking-changes territory — AGENTS.md warns its conventions differ from common knowledge), React 19.2 with experimental `<ViewTransition>` + the `experimental.viewTransition` flag, Tailwind v4, TypeScript 6.

**If wrong.** Upgrade churn and API breakage at dependency-bump time — not production incidents. The view-transition bet is explicitly contained: `next.config.ts` documents that the flag and `app/(app)/template.tsx` are deleted together if it misbehaves.

**Hardening direction.** None needed beyond what exists (Dependabot + CI). Accepted cost of being current.

---

## Reading order for fixes

If hardening work is ever scheduled, highest leverage first:

1. **#2** — DB trigger locking signed docs + snapshot at signing (closes the only concrete gap found).
2. **#3** — contract test for the signing RPCs (turns the known regression pattern into a CI failure).
3. **#1/#5** — automated RLS/policy audit per migration (one check covers both).
4. **#6** — fail-fast on missing `PIN_UNLOCK_SECRET`.

Everything else is watch-and-wait.
