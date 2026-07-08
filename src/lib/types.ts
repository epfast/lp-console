// Mirrors lp-skills/_shared/references/data-contract.md (schema v1).
// Consumers tolerate unknown extra fields; absent block key = not applicable
// for the tier, null = applicable but unavailable this month.

export type Tier = 'foundation' | 'growth' | 'authority'

export interface ClientEntry {
  name: string
  active: boolean
  tier: Tier
  industry: string | null
  domain: string | null
  repo: string | null
  folder: string
  location_name: string | null
  brand: string | null
  gbp_name: string | null
  tracked_terms: string[]
  quarter_marker_month: number | null
  /** Derived: basename of `folder`; the client dir under the clients root. */
  slug: string
}

export interface Mover {
  term: string
  from: number | null
  to: number | null
  url: string | null
}

export interface Rankings {
  total: number | null
  top3: number | null
  top10: number | null
  movers_up: Mover[]
  movers_down: Mover[]
}

export interface TrackedTerm {
  term: string
  position: number | null
  local_pack: { present: boolean; position: number | null } | null
  aio: { present: boolean; client_cited: boolean; cited_domains: string[] } | null
  top3_domains: string[]
}

export interface Gbp {
  rating: number | null
  review_count: number | null
  new_reviews: number | null
  nap_ok: boolean | null
}

export interface Ga4 {
  sessions: number | null
  organic_sessions: number | null
  conversions: number | null
  mom_pct: Record<string, number>
}

export interface GscTargetQuery {
  query: string
  page: string | null
  impressions: number | null
  clicks: number | null
  position: number | null
  ctr: number | null
}

export interface Gsc {
  totals: { impressions: number | null; clicks: number | null; position: number | null }
  target_queries: GscTargetQuery[]
}

export interface AiMention {
  platform: string
  query: string
  excerpt: string | null
  url: string | null
}

export interface AiBlock {
  mentions_google_aio: number | null
  mentions_chatgpt: number | null
  new_mentions: AiMention[]
}

export interface CompetitorMove {
  domain: string
  term: string
}

export interface CompetitorGbp {
  name: string
  rating: number | null
  review_count: number | null
}

export interface Competitors {
  entered_top3: CompetitorMove[]
  left_top3: CompetitorMove[]
  gbp: CompetitorGbp[]
}

export interface SnapshotV1 {
  schema_version: number
  meta: { client: string; month: string; pulled_at: string; tier: Tier }
  rankings: Rankings | null
  tracked_terms: TrackedTerm[] | null
  gbp: Gbp | null
  ga4: Ga4 | null
  gsc: Gsc | null
  /** Authority-only block: undefined = key absent (not applicable). */
  ai?: AiBlock | null
  competitors: Competitors | null
}

// --- checklist ---

export type WeekId = 'W1' | 'W2' | 'W3' | 'W4' | 'Q'

export interface ChecklistItem {
  /** Stable machine id before the colon; '' when the line has no key. */
  key: string
  label: string
  done: boolean
}

export interface ChecklistWeek {
  id: WeekId
  heading: string
  items: ChecklistItem[]
}

export interface Checklist {
  title: string | null
  weeks: ChecklistWeek[]
  deferred: ChecklistItem[]
}

// --- trend CSV ---

export interface TrendRow {
  month: string
  mentions_google_aio: number
  mentions_chatgpt: number
  queries_with_brand_present: number
  queries_total: number
  top_cited_competitor_domain: string
  notes: string
}

// --- lighthouse ---

export interface LighthousePage {
  url: string
  performance: number | null
  accessibility: number | null
  best_practices: number | null
  seo: number | null
  lcp_ms: number | null
  cls: number | null
  inp_ms: number | null
}

export interface LighthouseFile {
  pulled_at: string | null
  source: string | null
  pages: LighthousePage[]
}

// --- roadmap / changelog ---

export interface RoadmapItem {
  text: string
  done: boolean
  priority: number | null
}

export interface RoadmapSection {
  month: string
  source: string
  items: RoadmapItem[]
}

export interface Roadmap {
  sections: RoadmapSection[]
  /** Unchecked boxes anywhere in the file, sections or not. */
  openCount: number
}

export interface ChangelogEntry {
  date: string
  lines: string[]
}

// --- reports / runs / prospects ---

export interface ReportFile {
  month: string
  mdPath: string | null
  pdfPath: string | null
}

export interface RunLogEntry {
  ts: string
  run_id: string
  action: string
  client: string | null
  session_id: string | null
  status: 'ok' | 'error' | 'cancelled' | 'timeout' | string
  cost_usd: number | null
  turns: number | null
  duration_ms: number | null
  note: string | null
}

export interface ProspectEntry {
  domain: string
  company: string | null
  segment: string | null
  source: string | null
  status: string
  added: string | null
  briefed: string | null
}

// --- reader result ---

export type Result<T> =
  | { ok: true; data: T; asOf?: string }
  | { ok: false; reason: 'absent' | 'malformed'; message?: string }

export const absent = <T>(): Result<T> => ({ ok: false, reason: 'absent' })
export const malformed = <T>(message: string): Result<T> => ({
  ok: false,
  reason: 'malformed',
  message,
})

// --- feed ---

export type Severity = 'action' | 'warn' | 'info'

export interface FeedActionRef {
  kind: 'run' | 'copy' | 'link'
  label: string
  actionId?: string
  href?: string
  copyText?: string
}

export interface FeedCard {
  id: string
  clientSlug?: string
  severity: Severity
  title: string
  detail?: string
  action?: FeedActionRef
  secondary?: FeedActionRef
}
