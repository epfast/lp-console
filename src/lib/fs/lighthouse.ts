import { clientFile } from '@/lib/fs/paths'
import { listDir, readTextFile } from '@/lib/fs/io'
import { absent, malformed, type LighthouseFile, type LighthousePage, type Result } from '@/lib/types'

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function normalize(raw: unknown): LighthouseFile | null {
  if (typeof raw !== 'object' || raw === null) return null
  const o = raw as Record<string, unknown>
  const pages: LighthousePage[] = Array.isArray(o.pages)
    ? o.pages.flatMap((p) => {
        if (typeof p !== 'object' || p === null) return []
        const po = p as Record<string, unknown>
        if (typeof po.url !== 'string') return []
        return [{
          url: po.url,
          performance: num(po.performance),
          accessibility: num(po.accessibility),
          best_practices: num(po.best_practices),
          seo: num(po.seo),
          lcp_ms: num(po.lcp_ms),
          cls: num(po.cls),
          inp_ms: num(po.inp_ms),
        }]
      })
    : []
  return {
    pulled_at: typeof o.pulled_at === 'string' ? o.pulled_at : null,
    source: typeof o.source === 'string' ? o.source : null,
    pages,
  }
}

/** Newest data/YYYY-MM/lighthouse.json across all months. */
export async function readLatestLighthouse(
  slug: string,
): Promise<Result<LighthouseFile & { month: string }>> {
  const dir = clientFile(slug, 'data')
  if (!dir) return malformed(`bad path for ${slug}`)
  const months = (await listDir(dir))
    .filter((n) => /^\d{4}-\d{2}$/.test(n))
    .sort()
    .reverse()
  for (const month of months) {
    const file = clientFile(slug, 'data', month, 'lighthouse.json')
    if (!file) continue
    const text = await readTextFile(file)
    if (text === null) continue
    try {
      const parsed = normalize(JSON.parse(text))
      if (!parsed) return malformed(`lighthouse.json in ${month} is not an object`)
      return { ok: true, data: { ...parsed, month }, asOf: parsed.pulled_at ?? undefined }
    } catch (e) {
      return malformed(`lighthouse.json in ${month}: ${(e as Error).message}`)
    }
  }
  return absent()
}
