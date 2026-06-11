<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# i18n — every feature ships in English AND Spanish

The app is fully bilingual (EN/ES) via the hand-rolled system in `lib/i18n/`. These rules apply to ALL new code, on every branch:

1. **Never hardcode user-facing strings in JSX.** Every string a user can see (labels, buttons, placeholders, empty states, aria-labels, error messages) lives in the dictionaries.
2. **Add every new string to BOTH `lib/i18n/dictionaries/en.ts` and `es.ts` in the same commit.** `es` is typed as `Messages` (derived from `en`), so a missing or extra key fails `tsc` and therefore `next build` — the Vercel preview will be red until both files match.
3. **Server components:** `const d = await getDict()` from `lib/i18n/server`. **Client components:** `const d = useDict()` from `lib/i18n/client`. Use `t(template, vars)` from `lib/i18n/t` for `{placeholder}` interpolation and `plural(n, { one, other })` for counts.
4. **Dates/currency:** pass the locale — `formatDate(value, locale)` / `formatCurrency(cents, locale)` from `lib/utils` (`getLocale()` server-side, `useLocale()` client-side).
5. **Customer-facing output (PDFs, signing page, anything printed/sent) renders in the DOCUMENT's language, not the UI language.** Documents carry `documents.lang`; PDF templates take a `lang` prop and read `dictionaries[lang]` directly. New customer-facing artifacts must support a per-document EN/ES choice (reuse `components/lang-picker.tsx`).
6. **UI language preference:** `NEXT_LOCALE` cookie (set only in server actions / route handlers) + `profiles.preferred_language` (synced at login). The header toggle is `components/language-toggle.tsx` — don't add competing language switches.
7. **Adding a new language:** create `lib/i18n/dictionaries/xx.ts` typed as `Messages`, add the code to `locales` in `lib/i18n/config.ts`, add a label to `localeNames`. The compiler then walks you through every missing key. No DB migration needed (language columns are unconstrained text).
8. `react/jsx-no-literals` (warn) flags stray JSX literals in `app/**` and `components/**`. Treat warnings in changed files as a to-do, not noise.

# Definition of Done — every feature, before the PR

Run `/ship` (the project skill in `.claude/skills/ship/`) to walk this checklist, or do it by hand:

1. **`npm run check` passes** — lint + `tsc --noEmit` + unit tests (`vitest run`). This is the fast, no-server gate; run it after every feature.
2. **New pure logic in `lib/` gets unit tests**, co-located next to the source (`lib/foo.test.ts`). Import `describe/it/expect` from `vitest` explicitly (no globals).
3. **New or changed user flows get a Playwright spec in `e2e/`.** Async server components cannot be unit-tested in Vitest (Next 16 limitation) — e2e is the only coverage for page behavior. Run with `npm run test:e2e` (needs `E2E_EMAIL`/`E2E_PASSWORD` in `.env.local`; uses the dedicated `e2e@builtproof.test` account on the shared Supabase, whose data is RLS-confined). E2E is a deliberate separate step, not part of `check`.
4. **i18n holds**: every user-facing string in BOTH `en.ts` and `es.ts` (enforced by `tsc` and `lib/i18n/dictionaries/parity.test.ts`, which also checks `{placeholder}` sets match).
5. **Run the `/code-review` skill on the diff** and address findings before pushing.
6. Then the usual flow: branch → push → Vercel preview → PR → squash merge. CI (`.github/workflows/ci.yml`) re-runs lint/typecheck/unit tests on the PR; e2e runs on `main` pushes and manual dispatch.
7. **Ready-for-clear wrap-up** (after the preview is checked AND the PR is merged): sync `main` + delete the merged branch, then update memory (`followups-backlog.md` shipped/deferred, `builtproof-project.md` infra/migrations/decisions, `MEMORY.md` index) so nothing important lives only in the chat. `/ship` step 6 walks this; do it before `/clear`.
