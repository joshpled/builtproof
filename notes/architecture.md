# Builtproof — Architecture, Explained Simply

_Last updated 2026-06-12 (main @ `7af8516`). Audience: anyone — no prior knowledge of the codebase assumed. Every major file is listed: what it does, why it exists, and how it connects to the rest._

---

## 1. What is this app?

**Builtproof** is a business app for a handyman / home-services company. It keeps track of:

- **Customers** — who you work for
- **Jobs** — the work you're doing for them
- **Documents** — proposals, invoices, and receipts for those jobs
- **Signatures** — customers sign proposals on your phone or from a link you text them
- **Payments** — record cash/check/card payments against invoices
- **Materials** — shopping lists with Home Depot / Lowe's price comparison and markup
- **PDFs** — every document and materials list prints to a branded PDF

Two things make it unusual:

1. **It's fully bilingual (English/Spanish).** Every screen, button, and PDF exists in both languages. The UI language and each document's language are chosen independently — you can run the app in English and send a customer a Spanish proposal.
2. **It's built for non-technical users.** Big buttons, color-coded statuses, no required setup steps. The code goes out of its way to keep flows dead simple.

There's also a public **marketing site** (the landing page) and a **read-only demo account** anyone can try without signing up.

---

## 2. The big picture (ELI5)

Think of the app as a small restaurant:

- **Next.js (the building + waiters).** Next.js is the framework that runs the whole site. When your browser asks for a page, Next.js cooks the HTML **on the server** and sends it ready-to-eat. Buttons that need to change things send a little order slip back to the kitchen (a "server action").
- **Supabase (the locked filing cabinet).** Supabase is a hosted Postgres database plus login system plus file storage. Every row in every table is stamped with an `org_id` (which company it belongs to). The database itself — not the app code — refuses to show you rows from someone else's company. That guard is called **Row Level Security (RLS)** and it's the backbone of the whole security story.
- **Vercel (the landlord).** The app is deployed on Vercel. Every git branch gets its own preview URL; `main` is production.

```
 Browser ──▶ proxy.ts (doorman: refresh login, bounce strangers)
                │
                ▼
         Next.js server components  ──▶  Supabase (Postgres + RLS,
                │   (build the page)       Auth, file Storage)
                ▼
         HTML back to the browser
                │
   user clicks Save / Sign / Delete
                ▼
         "use server" actions (order slips) ──▶ Supabase again
```

There is **no separate backend service**. The Next.js app and the Supabase database are the entire system.

### Life of a click

1. You visit `/dashboard`. The request first passes through `proxy.ts` (Next 16's middleware). It refreshes your Supabase login cookie and, if you're not signed in, redirects you to `/login`.
2. The page file (`app/(app)/dashboard/page.tsx`) runs **on the server**, asks Supabase for your numbers, and renders HTML.
3. You click "Save" somewhere. The form calls a function in an `actions.ts` file marked `"use server"` — that function runs on the server, writes to Supabase, and tells Next.js which pages to re-render.
4. Supabase's RLS policies double-check every read and write: "does this row belong to this user's org?" Even a bug in the app code can't leak another company's data.

---

## 3. Folder map (30-second tour)

| Folder | What lives there |
|---|---|
| `app/` | Every page and URL in the app (Next.js App Router: folders = URLs) |
| `components/` | Reusable UI pieces (forms, editors, PDF templates, buttons) |
| `lib/` | Plain logic with no UI: Supabase clients, i18n, money math, PIN lock |
| `supabase/migrations/` | The database's history — every table, rule, and function, in order |
| `e2e/` | Playwright browser tests (click through the real app) |
| `scripts/` | One-off helpers: demo data seeder, icon generator |
| `notes/` | In-repo working docs (audits, reviews, this file) |
| `.github/workflows/` | CI — runs the checks on every PR |
| `.claude/skills/ship/` | The `/ship` checklist (Definition of Done) for AI-assisted work |

Root config files:

| File | What it does / why it exists |
|---|---|
| `package.json` | The app's ID card: dependencies and the command shortcuts. The one to know: `npm run check` = lint + typecheck + unit tests — the fast quality gate run before every PR. |
| `proxy.ts` | Next 16's middleware (renamed from `middleware.ts`). The doorman — see §5. Deliberately **skips** `/sign/*` (public signing links need no session) and static files. |
| `next.config.ts` | Two jobs: ① turns on experimental `viewTransition` (smooth page crossfades, paired with `app/(app)/template.tsx`); ② attaches strict **security headers** to every response — a Content-Security-Policy (with carve-outs for @react-pdf's WASM engine and blob worker), `X-Frame-Options: DENY`, HSTS, etc. |
| `tsconfig.json` | TypeScript settings; defines the `@/` import alias = repo root. |
| `eslint.config.mjs` | Lint rules. The custom one: `react/jsx-no-literals` warns on any hardcoded text in `app/**` and `components/**` JSX — that's the tripwire for the "everything goes through the dictionaries" i18n rule (a short allowlist covers brand names like "Builtproof", "Home Depot"). |
| `vitest.config.mts` | Unit-test runner config. Tests run in plain Node; a component test can opt into a browser-like DOM with a `// @vitest-environment jsdom` comment. |
| `playwright.config.ts` | Browser-test config. Runs tests **serially** (everyone shares one Supabase, so parallel tests would trample each other). Splits tests into a logged-out `public` project and a logged-in `chromium` project that reuses a saved login (`e2e/.auth/user.json`, generated by `auth.setup.ts`). Starts `npm run dev` locally, or a real production build in CI. |
| `postcss.config.mjs` | One line: enables Tailwind CSS v4. |
| `CLAUDE.md` / `AGENTS.md` | Rules for AI coding agents: the i18n laws and the Definition of Done checklist. |
| `README.md` | Still the stock create-next-app readme (the real docs are AGENTS.md + this file). |
| `.github/dependabot.yml` | Auto-PRs for dependency updates. |

---

## 4. The database (`supabase/migrations/`)

ELI5: a **migration** is a numbered, permanent diary entry — "on this day we added this table." Run them in order and you rebuild the database exactly. Never edit old ones; always add a new one.

### The tables (final state)

Everything money-related is stored in **cents** (integers) — no floating-point money bugs.

| Table | What it holds | Connections |
|---|---|---|
| `orgs` | One row per company: name, logo, address, phone. Also materials settings (`materials_zip`, `hd_store_id`, `lowes_store_id`), an `is_demo` flag, and a `stripe_account_id` placeholder for a future Stripe integration. | Everything else points here via `org_id`. |
| `profiles` | One row per **user**, keyed to Supabase's `auth.users`. Holds name, role, `preferred_language`, `preferred_theme`. | `org_id` → orgs. Created automatically at signup by the `handle_new_user` trigger. |
| `customers` | Name, phone, email, address, notes. | `org_id`. |
| `jobs` | A piece of work: title, description, `status` (lead → quoted → scheduled → in_progress → completed → paid → closed), scheduled date. | `customer_id` → customers. |
| `documents` | Proposal / invoice / receipt. Has a per-org sequential `number` (set by a trigger), `status` (draft → sent → accepted → paid / void), totals, dates, notes, **`lang`** (the language this document renders in), and the remote-signing fields `sign_token` + `sign_token_expires_at`. | `job_id` → jobs. |
| `line_items` | The rows on a document: description, qty, unit price, amount, position. May point at a `material_list_id` when a materials list was rolled in as one line. | `document_id` → documents. |
| `signatures` | Proof of signing: signer name/email, the signature as a PNG data URL, method (`in_person` or `remote`), the signer's IP, timestamp. | `document_id`. |
| `payments` | Amount, method (cash/check/card/…), paid-at, note. | `document_id`. |
| `files` | Metadata for job photos/files; the bytes live in the Supabase Storage bucket `job-files`. | `job_id`. |
| `material_lists` | A shopping list: name, default `markup_pct` (internal — the customer never sees it), status (open/ordered/archived). | Optional `job_id` and `document_id` links. |
| `material_items` | One material: name, model/SKU, qty, chosen `store` (home_depot / lowes / other), the two compared prices `hd_price` / `lowes_price`, resolved `unit_cost`, optional per-item markup override. | `list_id` → material_lists. |
| `material_catalog` | Per-org memory of every material ever used (deduped case-insensitively per org) — powers the autocomplete so the second job is faster than the first. | `org_id`. |
| `user_pins` | Hashed PIN per user + failed-attempt counter + lockout timestamp. Backs the lock screen (§8). | `user_id` → auth.users. |

### Database functions (the smart parts)

Some logic lives **inside** Postgres because that's the only place it's safe or race-free:

- `auth_org_id()` — "which org does the current logged-in user belong to?" Every RLS policy is one line: *you may touch a row only if its `org_id` equals `auth_org_id()`*.
- `handle_new_user()` — trigger on signup: creates the org and the profile in one shot, so a new user lands in a working account with zero setup.
- `set_document_number()` — trigger that hands out per-org document numbers 1, 2, 3… `0009` rewrote it to be race-proof (two documents created at the same instant can't get the same number).
- `get_document_for_signing(token)` — **SECURITY DEFINER** (runs with elevated rights, carefully): given a signing token, returns the document as JSON — but only if the token exists and hasn't expired. This is the *only* door into the database for an anonymous person holding a signing link.
- `record_signature(...)` — the matching write door: validates the token, expiry, name, image, that the document isn't empty (`0011`) and isn't already signed, blocks demo sessions (`0013`), then inserts the signature and bumps the document status — all in one atomic step.
- `set_user_pin / verify_user_pin / has_user_pin / clear_user_pin` — PIN hashing and brute-force lockout live in the DB (`pgcrypto`), so the hash never travels to the app.
- `dashboard_stats()` — returns all dashboard numbers (open jobs, unpaid total, collected this month, customer count) in **one** SQL round-trip instead of dragging whole tables into JavaScript. SECURITY INVOKER: it runs *as the caller*, so RLS automatically scopes it to your org.
- `is_demo_user()` + the `0013` **restrictive policies** — the demo account's hard wall (§9).

### Migration-by-migration

| File | Why it exists |
|---|---|
| `0001_init.sql` | The founding act: core tables, enums, RLS on everything, signup trigger, document-number trigger, `job-files` storage bucket policies. |
| `0002_lock_down_definer_functions.sql` | Security hardening: pinned `search_path` / tightened grants on the powerful SECURITY DEFINER functions. |
| `0003_signatures.sql` | Added the `signatures` table + the two signing RPCs + signing fields on documents. |
| `0005_signing_token_hardening.sql` | Signing links now **expire**; signature images validated in the DB too. |
| `0006_materials.sql` | The whole materials feature: lists, items, catalog, store columns on orgs, `line_items.material_list_id`. |
| `0007_pin_unlock.sql` | `user_pins` table + PIN functions. |
| `0008_i18n.sql` | `profiles.preferred_language` + `documents.lang`. Deliberately **no** CHECK constraint on the values — adding a third language later is a code-only change. |
| `0009_document_number_race.sql` | Fixed the duplicate-number race. |
| `0010_dashboard_stats.sql` | The one-round-trip dashboard aggregate. |
| `0011_record_signature_empty_guard.sql` | You can't sign an empty document. |
| `0012_signing_rpc_org_join.sql` | Corrected the org join inside the signing read RPC. |
| `0013_demo_read_only.sql` | `orgs.is_demo` + restrictive "demo may not write" policies on tables and storage. |
| `0014_preferred_theme.sql` | `profiles.preferred_theme` for the light/dark toggle. |

---

## 5. The front door: `proxy.ts` + Supabase clients

- **`proxy.ts`** — runs before almost every request. It delegates to `updateSession` and its `matcher` skips static files **and `/sign/*`** (public signing pages need no session, so why pay for an auth check).
- **`lib/supabase/middleware.ts`** — `updateSession()`: refreshes the Supabase auth cookies (sessions silently expire otherwise) and bounces logged-out visitors away from the protected sections (`/dashboard`, `/customers`, `/jobs`, `/documents`, `/settings`) to `/login`.
- **`lib/supabase/server.ts`** — `createClient()` for server code. Reads the user's cookies, so every query runs *as that user* and RLS applies. Used by every page and action.
- **`lib/supabase/client.ts`** — the browser-side twin. Used only where the browser must talk to Supabase directly: file uploads (`files-section.tsx`) and MFA enrollment/challenge.

Why three files? Cookies behave differently in middleware, in server components, and in the browser — each context gets the one correct wrapper, and nobody else ever touches connection details.

---

## 6. The pages (`app/`)

In the App Router, **folders are URLs** and `page.tsx` is the screen. Parenthesized folders like `(app)` group routes *without* appearing in the URL — they exist so each group can have its own layout. Each feature keeps its writes in a co-located `actions.ts` (`"use server"`) — the page renders, the action mutates.

### Root level

| File | What it does |
|---|---|
| `app/layout.tsx` | The outermost HTML shell. Builds metadata (using the request's own origin so previews aren't mislabeled), reads the `NEXT_LOCALE` cookie, and wraps everything in `I18nProvider` so any client component can ask "what language are we in?". |
| `app/globals.css` | Tailwind v4 entry + the design tokens (brand colors, dark/light variables). Dark is the default look. |
| `app/opengraph-image.tsx` | Auto-generates the branded preview card shown when the site is shared in chats/social. |

### `(marketing)` — the public site

| File | What it does |
|---|---|
| `layout.tsx` | Public chrome: logo, language toggle, Log in / Get started buttons. |
| `page.tsx` | The landing page — just stacks the section components: Hero → GuidedTour → Features → BilingualCallout → Pricing → FAQ → FinalCta, inside MotionProvider. |
| `login/page.tsx`, `signup/page.tsx` | Client-side forms calling the auth actions. Both offer Google sign-in; login also offers "Try the demo". Signup asks for a company name — the DB trigger builds the org from it. |
| `demo-actions.ts` | `startDemo()`: one click signs the visitor into the shared read-only demo account (only when `NEXT_PUBLIC_DEMO_ENABLED=true`). |

### `(app)` — the real app (login required)

| File | What it does |
|---|---|
| `layout.tsx` | **The bouncer chain.** In order: no profile → `/login`; full sign-in older than 7 days → `/auth/reauth`; 2FA enrolled but not passed this session → `/mfa`; PIN set but currently locked → `/lock`. Only then does it render the shell: logo, `AppNav`, `LanguageToggle`, sign-out, the demo banner when applicable, and the theme class (dark/light) on the wrapper. |
| `template.tsx` | Wraps every page in React's `<ViewTransition>` → native crossfade on navigation (the partner of the `next.config.ts` flag). |
| `loading.tsx` | Instant skeleton while a page's data loads. |
| `dashboard/page.tsx` | Home screen: calls the `dashboard_stats()` RPC and renders four headline numbers with `AnimatedStat` count-ups, plus a gentle `PinNudge` to set a PIN. |
| `customers/…` | List page, detail page (with the customer's jobs), `new/` + `[id]/edit/` (both thin wrappers around `CustomerForm`), and `actions.ts` (`createCustomer` / `updateCustomer` / `deleteCustomer`). |
| `jobs/…` | Same shape: list, detail, new, edit, `actions.ts` (+ `updateJobStatus` for the one-tap status dropdown). The detail page is the hub: customer info, status, **documents for this job**, **material lists**, and the photo/file area (`FilesSection`). |
| `documents/new/page.tsx` | Not a screen — a **redirector**. `/documents/new?job=X&type=proposal` creates the document via `createDocument` and lands you straight in the editor. (Deliberate UX: there is no "documents" index page; documents live under their job.) |
| `documents/[id]/page.tsx` | The document workspace: loads the document + lines + signature, then hands off to the client `DocumentEditor` and `SignControls`. |
| `documents/actions.ts` | The document brain: `createDocument`, `saveDocument` (autosave target — header fields, line items, totals), `setDocumentLang`, `recordPayment` (logs a payment, flips status to paid), `createSignToken` (mints a signing link valid **30 days**, marks the doc sent), `signInPerson` (validates name + PNG signature ≤ 300 KB, refuses empty or already-signed docs, stores the signature, bumps status), `deleteDocument`. Every write is demo-guarded. |
| `materials/[id]/page.tsx` | The materials-list workspace; hands off to `MaterialListEditor`. |
| `materials/actions.ts` | `saveMaterialList` (autosave target; also updates the per-org catalog), `searchMaterials` (autocomplete from the catalog), `createMaterialListForDocument` (turns a list into a single document line item at the marked-up price — store costs stay private), `deleteMaterialList`. |
| `settings/page.tsx` | Company profile (name/address/logo/store IDs), theme toggle, `PinSettings`, `MfaSettings`. |
| `settings/actions.ts` | `updateOrg`, `setTheme` (cookie + profile). |

### `auth/` — login plumbing

| File | What it does |
|---|---|
| `actions.ts` | `signIn` (password login; on success sets the unlock + 7-day cookies and restores saved language/theme via `syncPrefsFromProfile`), `signUp`, `signInWithGoogle` (redirects to Google and back via the *current* deployment's origin, so previews work), `signOut`. |
| `callback/route.ts` | Where Google sends you back; exchanges the code for a session, then does the same unlock/prefs setup as password login. |
| `confirm/route.ts` | Handles email-confirmation links. |
| `reauth/route.ts` | The 7-day backstop landing: clears the session and sends you to log in fresh. |
| `pin-actions.ts` | `setPin` / `clearPin` / `unlockWithPin` — thin wrappers over the DB PIN functions; `unlockWithPin` issues the unlock cookie. |

### Standalone screens & API

| File | What it does |
|---|---|
| `sign/[token]/page.tsx` | **The public signing page** — the only page an anonymous customer ever sees. Looks up the document via the `get_document_for_signing` RPC and renders entirely in **the document's language** (not the visitor's UI language). Friendly errors for expired/invalid/already-signed links. |
| `sign/[token]/sign-form.tsx` | Client side of signing: document summary, PDF download, `SignaturePad`, name/email fields. |
| `sign/[token]/actions.ts` | `submitRemoteSignature`: captures the signer's IP, calls the `record_signature` RPC, and **translates DB error messages into error codes** so the page can show them in Spanish too. |
| `lock/page.tsx` | The PIN lock screen (renders `PinLock`). |
| `mfa/page.tsx` | The 2FA code screen (renders `MfaChallenge`). |
| `api/unlock/heartbeat/route.ts` | Tiny POST endpoint that re-stamps the 15-minute unlock cookie while you're actively using the app (called by `UnlockKeepalive`). |

---

## 7. The toolbox (`lib/`)

Plain logic, no UI. Anything here that's pure gets a co-located `*.test.ts` unit test.

### i18n — the bilingual machinery (`lib/i18n/`)

ELI5: two phrasebooks (English and Spanish) with **identical tables of contents**. Code never says "Save" — it says `d.common.save` and the right phrasebook fills it in. If someone adds a phrase to one book and forgets the other, **the build fails** — that's the whole trick: TypeScript types the Spanish book as "must have exactly the English book's shape."

| File | What it does |
|---|---|
| `config.ts` | The ground truth: `locales = ["en","es"]`, default `en`, cookie name `NEXT_LOCALE`, native labels for pickers. |
| `dictionaries/en.ts` | Every English string, organized by feature (~550 lines). Defines the `Messages` type. |
| `dictionaries/es.ts` | Every Spanish string — typed as `Messages`, hence the build-failing parity. |
| `dictionaries/index.ts` | The lookup: `dictionaries[locale]`. |
| `dictionaries/parity.test.ts` | Belt-and-braces test: also checks the `{placeholder}` names match between languages. |
| `server.ts` | `getLocale()` (read the cookie), `getDict()` (phrasebook for this request), `getDictFor(locale)` (phrasebook for a *specific* language — used by PDFs and the signing page). |
| `client.tsx` | `I18nProvider` + `useLocale()` / `useDict()` for client components. |
| `t.ts` | `t("Hi {name}", {name})` placeholder filler, `plural()`, and `errMsg()` (error-code → localized message, with a safe generic fallback). |
| `error-codes.ts` | The contract for action errors: actions return `{ error: "linkExpired" }` (a **code**, never English text); the client translates it. This is why server errors show up in Spanish correctly. |
| `actions.ts` | `setLocale()`: sets the cookie, saves to your profile, re-renders everything. |

### Everything else in `lib/`

| File | What it does / why |
|---|---|
| `data.ts` | `getProfile()` — current user + their org in one query, wrapped in React `cache()` so layout + page + actions in one request share a single DB round-trip. Defines the `Org`/`Profile` types used everywhere. |
| `constants.ts` | The vocabulary lists: job statuses, document types/statuses, material stores + labels. One source of truth for both UI and validation. |
| `utils.ts` | `cn()` (Tailwind class merging), `formatCurrency(cents, locale)`, `formatDate(value, locale)`. The `es-US` locale trick keeps `$1,234.56` formatting while localizing month names. |
| `demo.ts` | The demo account's identity (`demo@builtproof.test`), the `NEXT_PUBLIC_DEMO_ENABLED` switch, and `isDemoSession()` — the *friendly* write guard (the *real* one is RLS, §9). |
| `pin-lock.ts` | The lock-screen engine: signed, expiring browser tokens (HMAC with `PIN_UNLOCK_SECRET`). Two cookies: **unlock** (15-minute sliding idle window) and **full-auth** (7-day "you must fully log in again" backstop, because Supabase's own session time-box is a paid feature). |
| `prefs.ts` | One shared cookie policy for preferences + `syncPrefsFromProfile()` — restores your saved language/theme on any new device at login. |
| `theme.ts` / `theme-server.ts` | Dark/light: cookie wins, then profile, then **dark by default**. Pure logic split from the cookie-reading wrapper so it's unit-testable. |
| `site-url.ts` | `siteOrigin()` — figures out "what URL is this deployment?" from request headers, so OAuth callbacks and signing links are correct on localhost, previews, and prod alike. Plus `safeNextPath()` (no open redirects). |
| `use-autosave.ts` | The autosave hook both big editors use: call `schedule()` on any change; after 800 ms of quiet it saves; overlapping saves coalesce; pending changes flush when the tab hides. Exposes a status (`idle/unsaved/saving/saved/error`) for the little badge. |
| `count-up.ts` | Pure easing math for the dashboard number animation. |
| `materials/calc.ts` | All materials money math, pure: line cost, list cost, marked-up total, store totals, savings comparisons. |
| `materials/links.ts` | Builds Home Depot / Lowe's search deep-links (sharpened by model number + the org's store IDs). |
| `marketing/demo-fixtures.ts` | The fictional "Rivera Home Services" data used by the landing-page mockups — mirrored by the real demo seed so marketing and demo match. |
| `marketing/mockup-script.ts` | The hero phone animation as a pure state machine: a list of timed steps (proposal builds → customer signs → invoice paid). The component just plays the script; the script is unit-tested. |

---

## 8. The UI pieces (`components/`)

### Primitives (`components/ui/`)

Small styled wrappers over plain HTML — `button`, `input`, `label`, `select`, `textarea`, `badge`, `card`, plus `numeric-input` (a number field that won't trigger iOS zoom and handles decimal typing sanely). Why: one place to keep the look consistent (soft borderless pills, card-per-row lists — the locked house style).

### Brand

- `brand/logo.tsx` — the "B" monogram (`BrandMark`) and full `Logo`, shared by the site, the app, the OG image, and the icon generator.
- `pdf-logo.tsx` — the same brand redrawn in @react-pdf primitives (PDFs can't use normal React DOM components), plus the PDF accent color.

### The two big editors

- `document-editor.tsx` — the proposal/invoice editor. Line-item rows (description / qty / price), tax, live totals, notes, dates, a `LangPicker` for the document's language, and a **Download PDF** button that builds the PDF *in the browser* (dynamically imports @react-pdf only when clicked, so the heavy library never slows page loads). Saves itself via `useAutosave` → `saveDocument`; `SaveStatusBadge` shows where it's at. If a materials list is attached, it appears as one read-only marked-up line.
- `material-list-editor.tsx` — the shopping-list editor: rows with `MaterialCombobox` autocomplete (from the org's catalog), `MaterialPriceCompare` (enter HD vs Lowe's prices, pick a store, see savings), markup, status, two PDFs (a customer-facing materials PDF and a per-store **pickup list** PDF), and "add to document" which rolls the list into a proposal/invoice line. Also autosaved.

### PDF templates (all rendered client-side by @react-pdf)

- `document-pdf.tsx` — the proposal/invoice/receipt template. Takes a `lang` prop and reads `dictionaries[lang]` **directly** — a PDF is in the *document's* language, never the UI's.
- `materials-pdf.tsx` — materials list (customer-safe: marked-up prices only).
- `pickup-list-pdf.tsx` — per-store shopping checklist with real store costs (internal use).

### Signing

- `sign-controls.tsx` — on the document page: get/copy the remote signing link, or sign **in person** right there.
- `signature-pad.tsx` — the finger/mouse drawing canvas; outputs a PNG data URL.
- `sign-form.tsx` (under `app/sign/`) — the customer's side, described in §6.

### Security UI

- `pin-lock.tsx` (the `/lock` screen), `pin-settings.tsx` (set/change/remove PIN), `pin-nudge.tsx` (dashboard hint), `unlock-keepalive.tsx` (invisible; pings the heartbeat API while you're active so the 15-minute window slides).
- `mfa-settings.tsx` (enroll TOTP with QR code) and `mfa-challenge.tsx` (the 6-digit prompt) — these talk to Supabase directly from the browser.

### App chrome & forms

- `app-nav.tsx` (main nav, highlights the active section), `page-header.tsx` (title + actions row), `language-toggle.tsx` (the **one** EN/ES switch in the header), `lang-picker.tsx` (per-document language choice — reused by anything customer-facing), `demo-banner.tsx`, `login-notice.tsx`, `status-select.tsx` (one-tap job status), `save-status.tsx`, `customer-form.tsx` / `job-form.tsx` (shared by their new + edit pages), `files-section.tsx` (job photos: uploads straight from the browser to the `job-files` storage bucket, downloads via short-lived signed URLs; hides write buttons in demo), `animated-stat.tsx`, `google-icon.tsx`.

### Marketing (`components/marketing/`)

`hero.tsx` + `hero-mockup.tsx` (the animated phone, driven by `mockup-script.ts`), `tour-screens.tsx` + `guided-tour.tsx` (step-through fake app screens — kept visually in lockstep with the real app by project rule), `features.tsx`, `bilingual-callout.tsx` (EN/ES side-by-side demo), `pricing.tsx`, `faq.tsx`, `final-cta.tsx`, `reveal.tsx` + `motion-provider.tsx` (scroll-in animations, honoring reduced-motion).

---

## 9. The security story (layers, ELI5)

Each layer assumes the ones above it failed:

1. **Login** (Supabase Auth: password or Google; optional TOTP 2FA forced by the app layout when enrolled).
2. **The doorman** (`proxy.ts`) — logged-out visitors can't even reach protected URLs.
3. **RLS** — the database refuses cross-org reads/writes no matter what the app code does. This is the load-bearing wall.
4. **PIN lock** — a phone-style lock screen *on top of* a valid login: 15-minute idle timeout (slid by the heartbeat), wrong-PIN lockout enforced in the DB, and a 7-day "log in properly again" backstop. Why: a contractor's phone gets left on truck seats.
5. **Signing links** — random UUID tokens, 30-day expiry, single-purpose SECURITY DEFINER doors that validate everything server-side (and record the signer's IP).
6. **Demo wall** — the demo account is blocked from writing by *restrictive RLS policies keyed on the JWT email* (`0013`). The `isDemoSession()` checks in actions are just politeness (nice error messages); the database is the actual wall.
7. **Headers** — CSP, frame-deny, HSTS etc. from `next.config.ts` blunt whole classes of browser attacks.

---

## 10. Tests & CI

| Piece | What it covers |
|---|---|
| **Vitest** (`lib/**/*.test.ts`, co-located) | Pure logic: i18n `t`/parity, money/date formatting, pin-lock tokens, theme resolution, site-url, count-up, mockup script, demo helpers. Run via `npm run test` (part of `npm run check`). |
| **Playwright** (`e2e/`) | Real-browser flows — the only possible coverage for server-component pages (they can't run in Vitest). `auth.setup.ts` logs in once and saves state; `dashboard.spec.ts` (logged-in basics), `landing.spec.ts` (public page, both languages), `demo.spec.ts` (demo account end-to-end, skips if demo isn't configured), `sign.spec.ts` (signing-link errors), `theme.spec.ts` (toggle + persistence). Uses the dedicated `e2e@builtproof.test` account whose data is RLS-confined. |
| **CI** (`.github/workflows/ci.yml`) | Job 1 on every PR + main push: lint, typecheck, unit tests. Job 2 (Playwright) on main pushes / manual dispatch only, until the suite earns PR status. |
| **`/ship`** (`.claude/skills/ship/SKILL.md`) | The Definition-of-Done walkthrough: `npm run check`, tests for new logic, e2e for new flows, i18n parity, code review, then branch → preview → PR → squash merge. |

**`scripts/`**: `seed-demo.sql` (idempotent — wipes and re-seeds the demo org with the fixed "Rivera Home Services" dataset; run as postgres so the demo write-wall doesn't block it), `generate-icons.mjs` (renders the favicon/app icons from the brand mark).

---

## 11. Worked example — one proposal, end to end

1. **Create the customer** → `customers/new` → `CustomerForm` → `createCustomer` action → `customers` table.
2. **Create the job** → `jobs/new` → `createJob` → `jobs` table (status `lead`).
3. **Build a materials list** from the job → `MaterialListEditor` → autosaves via `saveMaterialList`; prices compared HD vs Lowe's; catalog learns the items.
4. **Create the proposal** → job page → `/documents/new?job=…&type=proposal` → `createDocument` → straight into `DocumentEditor`. Type lines; `useAutosave` quietly calls `saveDocument`. Pull the materials list in as one marked-up line (`createMaterialListForDocument`). Pick Spanish in the `LangPicker` because that's the customer's language.
5. **Send for signature** → `SignControls` → `createSignToken` → doc status `sent`, link `/sign/<token>` valid 30 days → text it to the customer.
6. **Customer signs** on their phone: the public page (no login) loads via `get_document_for_signing`, renders in Spanish, they draw on `SignaturePad`, `submitRemoteSignature` → `record_signature` RPC validates everything and stores the signature → status `accepted`.
7. **Invoice & payment** → create an invoice the same way; when paid, `recordPayment` → status `paid` → the dashboard's "collected this month" number ticks up via `dashboard_stats()`.
8. Every PDF along the way is generated in the browser by the `*-pdf.tsx` templates, in the document's language.

---

## 12. Glossary

- **RSC / server component** — a React component that runs on the server and ships finished HTML. Default in this app; files marked `"use client"` run in the browser.
- **Server action** — a `"use server"` function the browser can call like a form submit; how all writes happen here.
- **RLS (Row Level Security)** — Postgres rules deciding row-by-row who may read/write; the app's real security boundary.
- **SECURITY DEFINER / INVOKER** — a DB function running with the *definer's* power (used sparingly, for the anonymous signing doors) vs. the *caller's* power (so RLS still applies, e.g. `dashboard_stats`).
- **Migration** — a numbered SQL diary entry; the database's git history.
- **Dictionary / `Messages`** — the typed phrasebooks in `lib/i18n/dictionaries/`; parity between EN and ES is enforced by the compiler.
- **Cents** — all money is integer cents; formatting to `$x.xx` happens only at display time.
