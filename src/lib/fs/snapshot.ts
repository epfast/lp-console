import { clientFile } from '@/lib/fs/paths'
import { listDir, readTextFile } from '@/lib/fs/io'
import {
  absent, malformed,
  type AiBlock, type Competitors, type Gbp, type Ga4, type Gsc,
  type Mover, type Rankings, type Result, type SnapshotV1, type Tier,
  type TrackedTerm,
} from '@/lib/types'

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function str(v: unknown): string | null {
  return typeof v === 'string' ? v : null
}

function bool(v: unknown): boolean | null {
  return typeof v === 'boolean' ? v : null
}

function strArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []
}

function obj(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null
}

function movers(v: unknown): Mover[] {
  if (!Array.isArray(v)) return []
  return v.flatMap((m) => {
    const o = obj(m)
    const term = o && str(o.term)
    if (!o || !term) return []
    return [{ term, from: num(o.from), to: num(o.to), url: str(o.url) }]
  })
}

function rankings(v: unknown): Rankings | null {
  const o = obj(v)
  if (!o) return null
  return {
    total: num(o.total),
    top3: num(o.top3),
    top10: num(o.top10),
    movers_up: movers(o.movers_up),
    movers_down: movers(o.movers_down),
  }
}

function trackedTerms(v: unknown): TrackedTerm[] | null {
  if (!Array.isArray(v)) return null
  return v.flatMap((t) => {
    const o = obj(t)
    const term = o && str(o.term)
    if (!o || !term) return []
    const lp = obj(o.local_pack)
    const aio = obj(o.aio)
    return [{
      term,
      position: num(o.position),
      local_pack: lp
        ? { present: lp.present === true, position: num(lp.position) }
        : null,
      aio: aio
        ? {
            present: aio.present === true,
            client_cited: aio.client_cited === true,
            cited_domains: strArray(aio.cited_domains),
          }
        : null,
      top3_domains: strArray(o.top3_domains),
    }]
  })
}

function gbp(v: unknown): Gbp | null {
  const o = obj(v)
  if (!o) return null
  return {
    rating: num(o.rating),
    review_count: num(o.review_count),
    new_reviews: num(o.new_reviews),
    nap_ok: bool(o.nap_ok),
  }
}

function ga4(v: unknown): Ga4 | null {
  const o = obj(v)
  if (!o) return null
  const mom = obj(o.mom_pct) ?? {}
  const mom_pct: Record<string, number> = {}
  for (const [k, val] of Object.entries(mom)) {
    const n = num(val)
    if (n !== null) mom_pct[k] = n
  }
  return {
    sessions: num(o.sessions),
    organic_sessions: num(o.organic_sessions),
    conversions: num(o.conversions),
    mom_pct,
  }
}

function gsc(v: unknown): Gsc | null {
  const o = obj(v)
  if (!o) return null
  const totals = obj(o.totals) ?? {}
  const queries = Array.isArray(o.target_queries) ? o.target_queries : []
  return {
    totals: {
      impressions: num(totals.impressions),
      clicks: num(totals.clicks),
      position: num(totals.position),
    },
    target_queries: queries.flatMap((q) => {
      const qo = obj(q)
      const query = qo && str(qo.query)
      if (!qo || !query) return []
      return [{
        query,
        page: str(qo.page),
        impressions: num(qo.impressions),
        clicks: num(qo.clicks),
        position: num(qo.position),
        ctr: num(qo.ctr),
      }]
    }),
  }
}

function ai(v: unknown): AiBlock | null {
  const o = obj(v)
  if (!o) return null
  return {
    mentions_google_aio: num(o.mentions_google_aio),
    mentions_chatgpt: num(o.mentions_chatgpt),
    new_mentions: Array.isArray(o.new_mentions)
      ? o.new_mentions.flatMap((m) => {
          const mo = obj(m)
          if (!mo) return []
          return [{
            platform: str(mo.platform) ?? 'unknown',
            query: str(mo.query) ?? '',
            excerpt: str(mo.excerpt),
            url: str(mo.url),
          }]
        })
      : [],
  }
}

function competitors(v: unknown): Competitors | null {
  const o = obj(v)
  if (!o) return null
  const moves = (arr: unknown) =>
    Array.isArray(arr)
      ? arr.flatMap((m) => {
          const mo = obj(m)
          const domain = mo && str(mo.domain)
          const term = mo && str(mo.term)
          return mo && domain && term ? [{ domain, term }] : []
        })
      : []
  return {
    entered_top3: moves(o.entered_top3),
    left_top3: moves(o.left_top3),
    gbp: Array.isArray(o.gbp)
      ? o.gbp.flatMap((g) => {
          const go = obj(g)
          const name = go && str(go.name)
          if (!go || !name) return []
          return [{ name, rating: num(go.rating), review_count: num(go.review_count) }]
        })
      : [],
  }
}

const TIERS = ['foundation', 'growth', 'authority'] as const

/** Lenient structural guard: unknown fields ignored, wrong-typed blocks -> null.
 *  Returns null only when the input is not an object at all. */
export function normalizeSnapshot(raw: unknown): SnapshotV1 | null {
  const o = obj(raw)
  if (!o) return null
  const meta = obj(o.meta) ?? {}
  const tier = TIERS.includes(meta.tier as Tier) ? (meta.tier as Tier) : 'foundation'
  return {
    schema_version: num(o.schema_version) ?? 0,
    meta: {
      client: str(meta.client) ?? '',
      month: str(meta.month) ?? '',
      pulled_at: str(meta.pulled_at) ?? '',
      tier,
    },
    rankings: rankings(o.rankings),
    tracked_terms: trackedTerms(o.tracked_terms),
    gbp: gbp(o.gbp),
    ga4: ga4(o.ga4),
    gsc: gsc(o.gsc),
    // Preserve the contract's absent-vs-null distinction for the authority block
    ai: 'ai' in o ? ai(o.ai) : undefined,
    competitors: competitors(o.competitors),
  }
}

export async function readSnapshot(slug: string, month: string): Promise<Result<SnapshotV1>> {
  const file = clientFile(slug, 'data', month, 'snapshot.json')
  if (!file) return malformed(`bad path for ${slug}/${month}`)
  const text = await readTextFile(file)
  if (text === null) return absent()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (e) {
    return malformed(`snapshot.json is not valid JSON: ${(e as Error).message}`)
  }
  const snap = normalizeSnapshot(parsed)
  if (!snap) return malformed('snapshot.json is not an object')
  return { ok: true, data: snap, asOf: snap.meta.pulled_at || undefined }
}

/** Months (ascending) that have a snapshot.json under data/. */
export async function listSnapshotMonths(slug: string): Promise<string[]> {
  const dir = clientFile(slug, 'data')
  if (!dir) return []
  const entries = await listDir(dir)
  const months: string[] = []
  for (const name of entries) {
    if (!/^\d{4}-\d{2}$/.test(name)) continue
    const file = clientFile(slug, 'data', name, 'snapshot.json')
    if (file && (await readTextFile(file)) !== null) months.push(name)
  }
  return months.sort()
}

export async function latestSnapshotMonth(slug: string): Promise<string | null> {
  const months = await listSnapshotMonths(slug)
  return months.at(-1) ?? null
}

/** Current month's snapshot (may be absent) plus the latest earlier one. */
export async function readSnapshotPair(
  slug: string,
  month: string,
): Promise<{ current: Result<SnapshotV1>; prev: Result<SnapshotV1>; prevMonth: string | null }> {
  const months = await listSnapshotMonths(slug)
  const prevMonthName = months.filter((m) => m < month).at(-1) ?? null
  const current = await readSnapshot(slug, month)
  const prev = prevMonthName ? await readSnapshot(slug, prevMonthName) : absent<SnapshotV1>()
  return { current, prev, prevMonth: prevMonthName }
}
