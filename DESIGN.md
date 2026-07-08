# LP Console design system

An editorial ops desk: the Lumière Pixel warm palette (ivory paper, espresso ink, amber accent) applied to a dashboard tuned for a 30-second daily scan. Restraint over decoration; hairline borders; square-leaning radii (4–8px); espresso-tinted shadows, no glow.

## Tokens (`src/styles/tailwind.css`)

Semantic OKLCH variables on `:root` / `.dark`, mapped through `@theme inline`:

- Surfaces: `background` (ivory / deep espresso), `card` (cream / raised espresso), `muted`
- Ink: `foreground`, `muted-foreground`
- Structure: `border`, `ring`
- Accent: `accent` = amber. **Once-per-view discipline**: alert badges and the active tab carry it; don't spread it.
- Status: `success`, `warning`, `destructive` (reserved for state, never series identity)
- Tiers: `tier-foundation` (rose-taupe), `tier-growth` (amber), `tier-authority` (deep red) — the playbook's dot colors
- Charts: `chart-1` (#b87f24 / #c08327), `chart-2` (#2a78d6 / #3987e5) — **validated per mode** with the dataviz six-checks script; if you add a series, re-validate, don't eyeball

## Type

- Inter (`font-sans`) for UI · JetBrains Mono (`font-mono`, `.tabular`) for every numeral, date cell, and log line · Fraunces (`font-display`) for the wordmark and page titles only.
- Labels: 10–11px uppercase, `tracking-[0.12em+]`, muted. Body: 12.5–13px.

## Components

`ui/` primitives: Card/CardTitle, StatTile (mono value + signed delta + AsOf), SeverityBadge/CountBadge, TierDot, ProgressDots (W1–W4 chips: filled=complete, amber=started, muted=untouched), AsOf, EmptyBlockCard (dashed border; names the producing skill + optional action), CopyButton. Feed cards carry a 2px severity left rail (`action`=amber, `warn`=orange, `info`=border).

## Rules

- Every number displays with its retrieval date (`<AsOf>`).
- Missing data explains itself (EmptyBlockCard), never renders a blank.
- Dark mode is a selected token set, not an inversion — both modes ship first-class.
- Charts: identity via legend + tooltip + table view (never color alone); one axis, ever.
- No emoji in UI copy. "Lumière Pixel" always keeps the è.
