import { clientFile } from '@/lib/fs/paths'
import { readTextFile } from '@/lib/fs/io'
import {
  absent, malformed,
  type Result, type Roadmap, type RoadmapItem, type RoadmapSection,
} from '@/lib/types'

const SECTION = /^##\s+(\d{4}-\d{2})\s*[-–—]\s*(.+)$/
const ITEM = /^-\s+\[( |x|X)\]\s+(.*)$/
const PRIORITY = /^P([1-3]):\s*(.*)$/

/** Pure parser per the contract's append protocol. openCount includes
 *  unchecked boxes outside recognized sections. */
export function parseRoadmap(text: string): Roadmap {
  const sections: RoadmapSection[] = []
  let current: RoadmapSection | null = null
  let openCount = 0

  for (const line of text.split(/\r?\n/)) {
    const s = SECTION.exec(line)
    if (s) {
      current = { month: s[1], source: s[2].trim(), items: [] }
      sections.push(current)
      continue
    }
    if (/^##\s+/.test(line)) {
      current = null
      continue
    }
    const i = ITEM.exec(line)
    if (i) {
      const done = i[1].toLowerCase() === 'x'
      if (!done) openCount++
      if (current) {
        const p = PRIORITY.exec(i[2].trim())
        const item: RoadmapItem = {
          text: (p ? p[2] : i[2]).trim(),
          done,
          priority: p ? Number(p[1]) : null,
        }
        current.items.push(item)
      }
    }
  }
  // Newest sections first for rendering
  sections.sort((a, b) => b.month.localeCompare(a.month))
  return { sections, openCount }
}

export async function readRoadmap(slug: string): Promise<Result<Roadmap>> {
  const file = clientFile(slug, 'roadmap.md')
  if (!file) return malformed(`bad path for ${slug}`)
  const text = await readTextFile(file)
  if (text === null) return absent()
  return { ok: true, data: parseRoadmap(text) }
}
