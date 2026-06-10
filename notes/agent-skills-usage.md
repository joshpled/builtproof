# Getting more out of Claude Code agent skills

Suggestions tailored to this project's workflow (solo dev, branch → Vercel preview → PR → squash merge, shared Supabase).

## High value, low effort

### 1. `/code-review` before each PR
Merges to main are solo — no human reviewer. Run `/code-review` (or `/code-review ultra` for big features like materials lists) on the branch before opening the PR. Catches bugs cheaply. The `--fix` flag applies findings directly to the working tree.

### 2. `cavecrew-investigator` for "where is X" questions
Same logic as caveman mode: token savings. "Where does PDF lang get read?" → the investigator returns a file:line table, ~60% smaller than grepping inline. Keeps the main context alive longer in big sessions.

### 3. `/verify` after features
The app has many user-facing flows (signing page, PIN unlock, share links). `/verify` runs the app and observes behavior — catches "compiles but broken" before the Vercel preview does.

### 4. `/fewer-permission-prompts`
One-time run. Scans transcripts, builds an allowlist in `.claude/settings.json`. Less permission-prompt clicking forever after.

## Medium value

### 5. `/simplify` after Claude writes feature code
Quality pass — reuse, dead code, over-engineering. Good fit since features ship fast and accumulate.

### 6. `/schedule` for routines
Example: a nightly cloud agent that checks Supabase advisors (`get_advisors`) and Vercel deploy health, then files issues. Both MCP servers are connected — the automation currently sits idle.

### 7. `cavecrew-builder` for mechanical edits
Typo fixes, single-function tweaks, dictionary key additions to `en.ts`/`es.ts`. Cheap, scoped, doesn't pollute the main conversation context.

## Patterns worth adopting

- **Plan mode for ambiguous features.** Before "add scheduling to invoices"-type asks, say "plan first" — Claude designs, you approve, then it builds. Avoids rework on architecture calls and protects previously locked decisions.
- **Background agents for parallel work.** Big refactor in flight and an unrelated bugfix needed? Spawn an agent with `isolation: worktree`; it runs in the background while the main thread stays free.

## Skip these (not worth it here)

- `statusline-setup`, `keybindings-help` — cosmetic.
- `Explore` agent — `cavecrew-investigator` is strictly better in this setup (compressed output).

## Biggest single win

Make `/code-review` a habit before PRs. Solo merge to main with a shared Supabase is the highest-risk surface, with zero review coverage today.
