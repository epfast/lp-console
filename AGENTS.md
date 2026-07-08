# LP Console — agent guide

Next.js 16 App Router · React 19 · TypeScript 6 strict · Tailwind v4 CSS-first (`@theme` in `src/styles/tailwind.css`, no config file) · npm with `legacy-peer-deps` · ESLint 9 flat · Prettier (single quote, no semi, tailwind plugin) · vitest for pure modules.

## Invariants — do not break these

1. **The console never writes client data except `runs.log`.** Readers are read-only; the only write path is the run manager's log append. Anything else that mutates the clients root is a bug.
2. **The data contract is upstream.** `lp-skills/_shared/references/data-contract.md` owns the shapes; `src/lib/types.ts` mirrors it. Change the contract first (and its consumers) before changing types here. v1 fields are never renamed.
3. **Readers degrade, never throw.** Absent file → `{ ok: false, reason: 'absent' }` → an EmptyBlockCard naming the producing skill. Malformed → error card. A broken client folder must never 500 a page.
4. **The feed is computed, never stored.** Pure functions in `src/lib/feed/rules.ts` with an injected clock; every rule has a boundary test and the fixture enumeration in `fixture.test.ts` pins the acceptance state.
5. **Run actions are allowlisted and budget-capped** in `src/lib/actions/registry.ts`. No action may push main, merge, send, or post. cwd is always the clients root.
6. **Numbers show their `pulled_at` date** (`<AsOf>`), and missing blocks explain themselves.

## Commands

`npm run dev` (fixture via .env.development) · `test` · `typecheck` · `lint` · `build` — run build+lint before finishing non-trivial changes. `scaffold` / `doctor` for real-root setup.

## Layout

`src/lib/fs/*` readers → `src/lib/feed/*` rules → `src/app/*` server components. `src/lib/run/*` is the claude -p bridge (spawn/manager) behind `/api/run`. Client components are limited to: theme toggle, tab nav, copy button, chart, run store/button/drawer.

## Style

Follow the existing token classes (`bg-card`, `text-muted-foreground`, tier/severity tokens) — see DESIGN.md. Numbers render in mono (`font-mono` or `.tabular`). No emoji in UI copy; "Lumière Pixel" keeps the accent. Fixture data is synthetic — keep it that way (no real client names).
