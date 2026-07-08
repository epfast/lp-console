import { fmtMonth } from '@/lib/format'
import type { ClientEntry } from '@/lib/types'

export interface ActionContext {
  client?: ClientEntry
  month: string
  clientsRoot: string
}

export interface ActionDef {
  id: string
  label: string
  description: string
  scope: 'client' | 'portfolio'
  kind: 'run' | 'copy'
  hidden?: boolean
  appliesTo?: (c: ClientEntry) => boolean
  buildPrompt: (ctx: ActionContext) => string
  /** Extra allowed tools beyond the base Read,Glob,Grep,Skill (run kind only). */
  allowedTools?: string[]
  /** Adds mcp__<LP_MCP_SERVER_NAME>__* to the allowlist at spawn time. */
  needsMcp?: boolean
  /** Hard spend cap passed as --max-budget-usd (CLI-verified). */
  maxBudgetUsd?: number
  /** Model override; default comes from LP_RUN_MODEL (else sonnet). */
  model?: string
  /** Where this prompt's canonical scheduled version lives, for traceability. */
  sourceLoop?: string
}

const name = (ctx: ActionContext) => ctx.client?.name ?? 'the client'
const slug = (ctx: ActionContext) => ctx.client?.slug ?? '<slug>'

const SNAPSHOT_SPEC = (ctx: ActionContext) => `Write ${slug(ctx)}/data/${ctx.month}/snapshot.json conforming to schema v1 per _shared/references/data-contract.md in the lp-skills repo (ga4: null and gsc: null until the analytics CLI exists; competitors derived from the pulls already made, no extra API calls; gbp.new_reviews = review_count minus the prior month's, null without a prior snapshot), and ${slug(ctx)}/data/${ctx.month}/delta-summary.md with first line "Pulled: YYYY-MM-DD". If ${slug(ctx)}/checklist-${ctx.month}.md exists, mark its snapshot: item checked and touch nothing else in that file. Do not write anything client-facing.`

export const ACTIONS: ActionDef[] = [
  {
    id: 'w1-snapshot',
    label: 'W1 snapshot',
    description: 'Pull and cache this month’s data snapshot for one client (idempotent).',
    scope: 'client',
    kind: 'run',
    sourceLoop: 'loops/w1-snapshot-task.md',
    allowedTools: ['Write', 'Edit'],
    needsMcp: true,
    maxBudgetUsd: 3,
    buildPrompt: (ctx) => {
      const c = ctx.client
      const authority = c?.tier === 'authority'
      return [
        `Pull the monthly data snapshot for ${name(ctx)} ONLY, exactly once, per client-website-month Pass 1 step 2. This working directory is the clients root; read clients.json here and process only the client whose folder ends with ${slug(ctx)}.`,
        `Idempotency gate: if ${slug(ctx)}/data/${ctx.month}/snapshot.json already exists, stop and report "skipped (exists)". One pull per client per month, never re-pull.`,
        `Pull via the DataForSEO MCP with batching per the dataforseo cost-discipline reference: dataforseo_labs_google_ranked_keywords and dataforseo_labs_google_historical_rank_overview for ${c?.domain ?? 'the domain'}; serp_organic_live_advanced on the 5 tracked_terms with location_name "${c?.location_name ?? ''}" capturing local pack and AI Overview presence; business_data_business_listings_search for the GBP block.${authority ? ' Tier is authority: also pull ai_opt_llm_ment_agg_metrics on the brand and domain.' : ''}`,
        SNAPSHOT_SPEC(ctx),
        'Finish with a one-line status: pulled, skipped (exists), or blocked (say why).',
      ].join('\n')
    },
  },
  {
    id: 'w1-snapshot-all',
    label: 'W1 snapshot (all clients)',
    description: 'The full monthly batch: every active client, one cached pull each.',
    scope: 'portfolio',
    kind: 'run',
    sourceLoop: 'loops/w1-snapshot-task.md',
    allowedTools: ['Write', 'Edit'],
    needsMcp: true,
    maxBudgetUsd: 8,
    buildPrompt: (ctx) =>
      [
        'Pull the monthly data snapshot for every active client, exactly once each, per client-website-month Pass 1 step 2. This working directory is the clients root; read clients.json here and process every client with active=true.',
        `Idempotency gate: skip any client whose data/${ctx.month}/snapshot.json already exists.`,
        'For each remaining client pull via the DataForSEO MCP with batching per the dataforseo cost-discipline reference: ranked keywords + historical rank overview for the domain, serp_organic_live_advanced on the 5 tracked_terms with their location_name (local pack + AI Overview presence), business_data_business_listings_search for GBP, and for authority tier ai_opt_llm_ment_agg_metrics on brand and domain.',
        `Write each client's data/${ctx.month}/snapshot.json to schema v1 per _shared/references/data-contract.md (ga4/gsc null until the analytics CLI exists; competitors derived from the pulls; new_reviews vs prior month) and delta-summary.md with first line "Pulled: YYYY-MM-DD". Tick the snapshot: checklist item where the checklist exists.`,
        'Do not write anything client-facing. Finish with a one-line status per client: pulled, skipped (exists), or blocked (say why).',
      ].join('\n'),
  },
  {
    id: 'aeo-delta',
    label: 'Topical-map delta',
    description: 'W2 planning: turn the cached snapshot into 2-5 prioritized briefs.',
    scope: 'client',
    kind: 'run',
    appliesTo: (c) => c.tier !== 'foundation',
    allowedTools: ['Write', 'Edit'],
    needsMcp: true,
    maxBudgetUsd: 3,
    buildPrompt: (ctx) =>
      [
        `Run the aeo-topical-map skill in monthly-delta mode for ${name(ctx)} against the cached snapshot at ${slug(ctx)}/data/${ctx.month}/snapshot.json (this working directory is the clients root).`,
        `Produce 2 to 5 prioritized briefs formatted for seo-aeo-copywriter and write them to ${slug(ctx)}/data/${ctx.month}/briefs.md.`,
        `Append prioritized questions NOT being built this month to ${slug(ctx)}/roadmap.md as a "## ${ctx.month} - aeo-topical-map" section per the data contract; never rewrite prior sections.`,
        'Briefs only, for Eric’s approval. Do not build pages. Do not touch the client repo.',
      ].join('\n'),
  },
  {
    id: 'review-drafts',
    label: 'Review response drafts',
    description: 'Draft replies to new reviews in the client voice; nothing is posted.',
    scope: 'client',
    kind: 'run',
    allowedTools: ['Write'],
    needsMcp: true,
    maxBudgetUsd: 1.5,
    buildPrompt: (ctx) =>
      [
        `Run review-response-writer for ${name(ctx)} (GBP listing: "${ctx.client?.gbp_name ?? ''}").`,
        `Read the cached snapshot at ${slug(ctx)}/data/${ctx.month}/snapshot.json for the GBP context; pull current review text via the DataForSEO business listings endpoint if needed.`,
        `Draft a response for every review awaiting one, in the client voice with vertical compliance, and write the drafts to ${slug(ctx)}/data/${ctx.month}/review-drafts.md for Eric's approval.`,
        'POST NOTHING anywhere. Drafts only.',
      ].join('\n'),
  },
  {
    id: 'monthly-report',
    label: 'Monthly report (markdown)',
    description: 'W4: draft the report from the cached snapshot. PDF stays an interactive step.',
    scope: 'client',
    kind: 'run',
    allowedTools: ['Write'],
    maxBudgetUsd: 1.5,
    buildPrompt: (ctx) =>
      [
        `Run monthly-client-report for ${name(ctx)} for ${fmtMonth(ctx.month)} using ONLY the cached data in ${slug(ctx)}/data/${ctx.month}/ (snapshot.json, delta-summary.md, ai-visibility.md if present), ${slug(ctx)}/05-reports/visibility-trend.csv if present, and the shipped work in ${slug(ctx)}/changelog.md. Do not pull any new data.`,
        `Write markdown only to ${slug(ctx)}/05-reports/${ctx.month}-report.md per the data contract. The LP-branded PDF is a separate interactive step.`,
        'Include the quarterly game plan section only if this is the client’s quarter-marker month. Report down months honestly.',
      ].join('\n'),
  },
  {
    id: 'visibility-trend',
    label: 'AI visibility trend row',
    description: 'Monthly measured AI-visibility entry (authority tier).',
    scope: 'client',
    kind: 'run',
    appliesTo: (c) => c.tier === 'authority',
    sourceLoop: 'loops/visibility-monthly-routine.md',
    allowedTools: ['Write', 'Edit'],
    needsMcp: true,
    maxBudgetUsd: 2,
    buildPrompt: (ctx) =>
      [
        `Produce this month's AI-visibility trend entry for ${name(ctx)} per the ai-visibility-audit skill in measured mode (this working directory is the clients root).`,
        `If ${slug(ctx)}/data/${ctx.month}/ai-visibility.md already exists, stop and report "skipped (exists)".`,
        'Measured pull via the DataForSEO MCP (batch and cache per the dataforseo reference): ai_opt_llm_ment_agg_metrics on brand and domain for platforms google and chat_gpt; ai_optimization_llm_response on the tracked query set; serp_organic_live_advanced AI Overview citations on the same queries. Label every data point with platform and retrieval date; never fabricate an AI answer.',
        `Append one row to ${slug(ctx)}/05-reports/visibility-trend.csv (exact columns and RFC4180 quoting per the data contract; create with header if missing; never rewrite prior rows) and write ${slug(ctx)}/data/${ctx.month}/ai-visibility.md with per-query evidence and any NEW mention flagged as a headline win.`,
        'Client-facing nothing.',
      ].join('\n'),
  },
  {
    id: 'prospect-teardowns',
    label: 'Prospect teardowns',
    description: 'Work the studio teardown queue: up to 3 briefs, contact no one.',
    scope: 'portfolio',
    kind: 'run',
    sourceLoop: 'loops/prospect-teardown-queue.md',
    allowedTools: ['Write', 'Edit'],
    needsMcp: true,
    maxBudgetUsd: 5,
    buildPrompt: () =>
      [
        'Work the prospect teardown queue in _prospects/ under this working directory (the clients root), so outreach always has a real, current hook.',
        'Read _prospects/queue.json. Take up to 3 entries with status queued, oldest first.',
        'Run the prospect-teardown skill on each: site, Google Business Profile, and SEO footprint, with the DataForSEO MCP as primary source per the skill.',
        'Save each brief to _prospects/inbox/<domain>.md including the top 3 specific findings and the suggested opener. Set the entry’s status to "briefed" and add "briefed": "<today>" per the data contract.',
        'Contact no one. Send nothing. Enroll nothing. If fewer than 5 queued entries remain, end with the line: QUEUE LOW.',
      ].join('\n'),
  },
  {
    id: 'noop-echo',
    label: 'Connection test',
    description: 'Cheap end-to-end prover for the run engine.',
    scope: 'portfolio',
    kind: 'run',
    hidden: true,
    allowedTools: [],
    maxBudgetUsd: 0.1,
    model: 'haiku',
    buildPrompt: () => 'Reply with the single word OK.',
  },
  // --- copy-only: gates need a human in the loop ---
  {
    id: 'month-kickoff',
    label: 'Month kickoff',
    description: 'Start the client-website-month cycle in an interactive session.',
    scope: 'client',
    kind: 'copy',
    buildPrompt: (ctx) =>
      `Run the month for ${name(ctx)} (${ctx.client?.tier ?? ''} tier) per the client-website-month skill. Client folder: ${slug(ctx)} under the clients root. Create checklist-${ctx.month}.md from the playbook template if it is missing, then start Pass 1 and stop at the first GATE. Repo: ${ctx.client?.repo ?? '(see clients.json)'}.`,
  },
  {
    id: 'maintenance-routine',
    label: 'Maintenance run',
    description: 'The W1 dependency/security pass; PR to preview, human merges.',
    scope: 'client',
    kind: 'copy',
    sourceLoop: 'loops/w1-maintenance-routine.md',
    buildPrompt: (ctx) =>
      `Run nextjs-site-maintenance end to end for ${name(ctx)} on ${ctx.client?.repo ?? 'the client repo'}: scan for outdated packages and vulnerabilities, classify by risk, apply safe updates, verify with build, typecheck, lint, tests and the Playwright visual pass, then push everything to the preview branch and open the PR for review. Never push main; I merge.`,
  },
  {
    id: 'quarterly-pack',
    label: 'Quarterly audit prompts',
    description: 'The five quarterly overlay prompts, ready to paste one at a time.',
    scope: 'client',
    kind: 'copy',
    buildPrompt: (ctx) => {
      const n = name(ctx)
      const s = slug(ctx)
      return [
        `1) PERFORMANCE - Run site-performance-audit for ${n} (repo ${ctx.client?.repo ?? ''}). Write lab results to ${s}/data/${ctx.month}/lighthouse.json per the data contract and append unimplemented findings to ${s}/roadmap.md.`,
        `2) ACCESSIBILITY - Run wcag-accessibility-audit for ${n}. Findings table first; on my approval implement fixes on preview. Append unfixed findings to ${s}/roadmap.md.`,
        `3) AI VISIBILITY - Run the full ai-visibility-audit for ${n} in measured mode. Append fixes not scheduled to ${s}/roadmap.md.`,
        `4) SCHEMA SWEEP - Run json-ld-structured-data in audit mode across ${n}'s site; validate every page's structured data and fix on preview.`,
        `5) CONTENT PRUNE - From the cached snapshots in ${s}/data/, list pages with zero demand or traffic for 2+ quarters with a refresh/consolidate/301 recommendation each, for my approval.`,
      ].join('\n\n')
    },
  },
]

export function getAction(id: string): ActionDef | null {
  return ACTIONS.find((a) => a.id === id) ?? null
}

export function buildCopyText(id: string, ctx: ActionContext): string | null {
  const action = getAction(id)
  if (!action) return null
  return action.buildPrompt(ctx)
}
