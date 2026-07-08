# LP Console

Local client-management dashboard over the Lumière Pixel skill system. Three invariants:

- **Files are the database.** The console renders the client folders that the skills and loops write (`snapshot.json`, checklists, trend CSVs, roadmaps). No database, no sync; git is the history layer.
- **Skills are the agents.** The Agents Feed is computed from filesystem state on every load. Action buttons either copy a ready prompt or spawn `claude -p` headless with the right skill, cwd, and tool allowlist.
- **The console is glass.** It holds no credentials, writes nothing to client data except `runs.log`, and preserves every human gate: it opens a PR page, never merges; drafts a review reply, never posts.

The contract everything reads is `lp-skills/_shared/references/data-contract.md`.

## Quickstart (fixture)

```
npm install
npm run dev        # http://localhost:3000
```

The committed `.env.development` points at the in-repo synthetic fixture (`fixtures/clients-root`) with the clock frozen at 2026-07-08, so the portfolio, all seven tabs, and the feed render deterministic data. The header shows a `fixture` badge while this is active.

```
npm run test       # parser + feed-rule suites (incl. the fixture acceptance state)
npm run typecheck
npm run lint
npm run build
```

## Pointing at real data (one-time setup)

1. `npm run scaffold` — creates `~/lp-clients` with an empty `clients.json` and `_prospects/` (idempotent, never overwrites).
2. **Trust:** run `claude` once inside `~/lp-clients`, accept the trust dialog, exit. Headless runs use that folder as cwd.
3. **MCP:** the DataForSEO server must be visible from `~/lp-clients` (it is currently registered only under the `~/apps` project scope). From `~/lp-clients`:
   `claude mcp add --transport http DataForSEO https://mcp.dataforseo.com/http --header "Authorization: Basic <key>"`
   (add `--scope user` to share it machine-wide). Confirm with `claude mcp list`; if the name differs from `DataForSEO`, set `LP_MCP_SERVER_NAME` — the run allowlists are built as `mcp__<name>__*` and the name is case-sensitive.
4. Create `.env.local`:
   ```
   LP_CLIENTS_ROOT=~/lp-clients
   LP_TODAY=
   ```
5. `npm run doctor` — PASS/FAIL on: clients root + registry, claude binary, MCP visibility from the clients root, installed skills, data contract. All green means the run buttons are safe; copy-prompt actions work regardless.
6. First client: run the **client-onboarding** skill — it scaffolds the client folder and registry entry per the contract.

## Environment

| Var | Default | Purpose |
|---|---|---|
| `LP_CLIENTS_ROOT` | `~/lp-clients` | Root the console renders. Relative paths resolve from the repo (the fixture default). |
| `LP_SKILLS_ROOT` | sibling `../lp-skills` | Used by doctor and action traceability. |
| `LP_TODAY` | real clock | ISO date freezing the feed clock (fixture uses 2026-07-08). Blank = unset. |
| `LP_CLAUDE_BIN` | resolved from PATH | Absolute path to claude when resolution needs overriding. |
| `LP_MCP_SERVER_NAME` | `DataForSEO` | MCP server name for run allowlist wildcards. |
| `LP_RUN_MODEL` | `sonnet` | Default model for run actions (noop test pins haiku). |
| `LP_RUN_TIMEOUT_MS` | `900000` | Hard kill for a run (15 min). |

## Run actions

Every run spawns `claude -p` with **cwd = the clients root**, the prompt on stdin, `--permission-mode dontAsk`, a per-action `--allowedTools` list, and a per-action `--max-budget-usd` cap. One run per client at a time; a portfolio run requires everything quiet. Each run appends one JSONL line to `<client>/runs.log` (or the root `runs.log` for portfolio runs) — the console's only write into client data.

| Action | Scope | Budget cap | Writes |
|---|---|---|---|
| W1 snapshot | client / all | $3 / $8 | `data/<month>/snapshot.json`, `delta-summary.md`, checklist tick |
| Topical-map delta | client (growth+) | $3 | `data/<month>/briefs.md`, roadmap append |
| Review drafts | client | $1.50 | `data/<month>/review-drafts.md` (posts nothing) |
| Monthly report | client | $1.50 | `05-reports/<month>-report.md` (PDF stays interactive) |
| Visibility trend | client (authority) | $2 | trend CSV row + `ai-visibility.md` |
| Prospect teardowns | portfolio | $5 | `_prospects/inbox/*.md`, queue statuses |
| Connection test | hidden | $0.10 | nothing (haiku "OK" prover) |

Copy-only actions (month kickoff, maintenance run, quarterly audit pack) exist because their gates need a human in an interactive session. No action can push main, merge, send email, or post a review — those verbs do not exist in the registry.

## Known limits (v1)

- A dev-server restart orphans a live run: the child finishes and logs, but the drawer loses it (`GET /api/run` reattach only covers page refreshes).
- The reattach view polls every 2s instead of streaming.
- Chat rail (`--resume` threading) and the client-facing hosted dashboard are later phases.
