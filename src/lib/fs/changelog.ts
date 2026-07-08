import { clientFile } from '@/lib/fs/paths'
import { readTextFile } from '@/lib/fs/io'
import { absent, malformed, type ChangelogEntry, type Result } from '@/lib/types'

const DATE_HEADING = /^##\s+(\d{4}-\d{2}-\d{2})\b/

/** Entries newest-first. */
export function parseChangelog(text: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = []
  let current: ChangelogEntry | null = null
  for (const line of text.split(/\r?\n/)) {
    const h = DATE_HEADING.exec(line)
    if (h) {
      current = { date: h[1], lines: [] }
      entries.push(current)
      continue
    }
    if (/^##?\s+/.test(line)) {
      current = null
      continue
    }
    if (current && line.trim() !== '') current.lines.push(line.replace(/^-\s*/, '').trim())
  }
  entries.sort((a, b) => b.date.localeCompare(a.date))
  return entries
}

export async function readChangelog(slug: string): Promise<Result<ChangelogEntry[]>> {
  const file = clientFile(slug, 'changelog.md')
  if (!file) return malformed(`bad path for ${slug}`)
  const text = await readTextFile(file)
  if (text === null) return absent()
  return { ok: true, data: parseChangelog(text) }
}
