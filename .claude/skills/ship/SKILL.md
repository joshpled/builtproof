---
name: ship
description: Pre-PR gate for a finished feature. Runs the Definition of Done — lint/typecheck/unit tests, optional e2e, i18n parity check, and a /code-review pass — then summarizes what's left before the PR. Trigger when the user says "ship", "ship it", "finish the feature", "pre-PR check", or "run the DoD".
---

# /ship — Definition of Done walkthrough

Run these steps in order. Stop and report on the first hard failure; otherwise carry all results to the final summary.

## 1. Fast gate

Run `npm run check` (lint + `tsc --noEmit` + `vitest run`). Any failure here is a hard stop: report the failing output and fix before continuing.

## 2. E2E (conditional)

Decide whether the feature touched routes, pages, server actions, middleware, or any user-visible flow:

- If yes → run `npm run test:e2e` (requires `E2E_EMAIL`/`E2E_PASSWORD` in `.env.local`; boots the dev server via Playwright's webServer if one isn't already running).
- If only pure `lib/` logic, styling, or docs changed → skip, and say so in the summary.
- If unsure → ask the user.

If the feature added a new user flow with no covering spec in `e2e/`, flag that as a DoD gap in the summary (offer to write the spec).

## 3. i18n parity

Run `git diff --stat main...HEAD -- lib/i18n/dictionaries/`. If exactly one of `en.ts`/`es.ts` changed, that's a violation of the i18n rule — flag it (the parity unit test and `tsc` should also have caught it in step 1, but check anyway in case strings were hardcoded in JSX instead). Also check lint output from step 1 for `react/jsx-no-literals` warnings in changed files.

## 4. Code review

Invoke the `code-review` skill (via the Skill tool) on the current diff. Address or explicitly defer each finding; deferred findings go in the summary.

## 5. Summary

End with a short pass/fail table:

| Step | Result |
|---|---|
| check (lint+tsc+unit) | ✅ / ❌ |
| e2e | ✅ / ⏭ skipped (reason) |
| i18n parity | ✅ / ❌ |
| code review | ✅ clean / N findings (M fixed, K deferred) |

Then list anything still blocking the PR. If everything passes, say it's ready for branch → push → Vercel preview → PR → squash merge.
