import { clientFile } from '@/lib/fs/paths'
import { readTextFile } from '@/lib/fs/io'
import { absent, malformed, type Result, type TrendRow } from '@/lib/types'
import Papa from 'papaparse'

export const TREND_COLUMNS = [
  'month',
  'mentions_google_aio',
  'mentions_chatgpt',
  'queries_with_brand_present',
  'queries_total',
  'top_cited_competitor_domain',
  'notes',
] as const

const NUMERIC = new Set([
  'mentions_google_aio',
  'mentions_chatgpt',
  'queries_with_brand_present',
  'queries_total',
])

/** Pure parser: exact contract header required, numerics coerced,
 *  rows sorted by month ascending. */
export function parseTrend(text: string): Result<TrendRow[]> {
  const parsed = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
  })
  const fields = parsed.meta.fields ?? []
  const missing = TREND_COLUMNS.filter((c) => !fields.includes(c))
  if (missing.length > 0) {
    return malformed(`visibility-trend.csv is missing columns: ${missing.join(', ')}`)
  }
  const rows: TrendRow[] = []
  for (const raw of parsed.data) {
    if (!raw.month || !/^\d{4}-\d{2}$/.test(raw.month)) continue
    const row = {
      month: raw.month,
      top_cited_competitor_domain: raw.top_cited_competitor_domain ?? '',
      notes: raw.notes ?? '',
    } as TrendRow
    for (const col of NUMERIC) {
      const n = Number(raw[col])
      ;(row as unknown as Record<string, number>)[col] = Number.isFinite(n) ? n : 0
    }
    rows.push(row)
  }
  rows.sort((a, b) => a.month.localeCompare(b.month))
  return { ok: true, data: rows, asOf: rows.at(-1)?.month }
}

export async function readTrend(slug: string): Promise<Result<TrendRow[]>> {
  const file = clientFile(slug, '05-reports', 'visibility-trend.csv')
  if (!file) return malformed(`bad path for ${slug}`)
  const text = await readTextFile(file)
  if (text === null) return absent()
  return parseTrend(text)
}
