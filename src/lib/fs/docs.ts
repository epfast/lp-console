import { clientFile } from '@/lib/fs/paths'
import { fileExists, listDir, readTextFile } from '@/lib/fs/io'
import { fmtMonth } from '@/lib/format'
import { absent, malformed, type Result } from '@/lib/types'

export interface DocContent {
  name: string
  title: string
  markdown: string
}

/** Allowlisted doc names -> client-relative markdown paths. Anything else 404s. */
export function resolveDocPath(name: string): { rel: string[]; title: string } | null {
  if (name === 'roadmap') return { rel: ['roadmap.md'], title: 'Roadmap' }
  if (name === 'changelog') return { rel: ['changelog.md'], title: 'Changelog' }
  let m = /^delta-summary-(\d{4}-\d{2})$/.exec(name)
  if (m) return { rel: ['data', m[1], 'delta-summary.md'], title: `Delta summary — ${fmtMonth(m[1])}` }
  m = /^ai-visibility-(\d{4}-\d{2})$/.exec(name)
  if (m) return { rel: ['data', m[1], 'ai-visibility.md'], title: `AI visibility — ${fmtMonth(m[1])}` }
  m = /^briefs-(\d{4}-\d{2})$/.exec(name)
  if (m) return { rel: ['data', m[1], 'briefs.md'], title: `Content briefs — ${fmtMonth(m[1])}` }
  m = /^review-drafts-(\d{4}-\d{2})$/.exec(name)
  if (m) return { rel: ['data', m[1], 'review-drafts.md'], title: `Review drafts — ${fmtMonth(m[1])}` }
  m = /^report-(\d{4}-\d{2})$/.exec(name)
  if (m) return { rel: ['05-reports', `${m[1]}-report.md`], title: `Monthly report — ${fmtMonth(m[1])}` }
  return null
}

/** Newest data/YYYY-MM/ month containing the given file. */
export async function latestDataDocMonth(slug: string, filename: string): Promise<string | null> {
  const dir = clientFile(slug, 'data')
  if (!dir) return null
  const months = (await listDir(dir))
    .filter((n) => /^\d{4}-\d{2}$/.test(n))
    .sort()
    .reverse()
  for (const month of months) {
    const file = clientFile(slug, 'data', month, filename)
    if (file && (await fileExists(file))) return month
  }
  return null
}

export async function readDoc(slug: string, name: string): Promise<Result<DocContent>> {
  const resolved = resolveDocPath(name)
  if (!resolved) return malformed(`unknown document: ${name}`)
  const file = clientFile(slug, ...resolved.rel)
  if (!file) return malformed(`bad path for ${slug}`)
  const text = await readTextFile(file)
  if (text === null) return absent()
  return { ok: true, data: { name, title: resolved.title, markdown: text } }
}
