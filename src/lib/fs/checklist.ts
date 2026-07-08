import { clientFile } from '@/lib/fs/paths'
import { readTextFile } from '@/lib/fs/io'
import {
  absent, malformed,
  type Checklist, type ChecklistItem, type ChecklistWeek, type Result, type WeekId,
} from '@/lib/types'

const WEEK_HEADING = /^##\s+(W[1-4]|Q)\b\s*[-–—]?\s*(.*)$/
const DEFERRED_HEADING = /^##\s+Deferred\b/i
const ITEM = /^-\s+\[( |x|X)\]\s+(?:([a-z][a-z0-9-]*):\s*)?(.*)$/
const TITLE = /^#\s+(.+)$/

/** Pure parser per the data contract: `## W1..W4|Q` sections with
 *  `- [ ] key: label` items. Unknown keys and keyless items still count. */
export function parseChecklist(text: string): Checklist {
  const weeks: ChecklistWeek[] = []
  const deferred: ChecklistItem[] = []
  let title: string | null = null
  let section: ChecklistWeek | 'deferred' | null = null

  for (const line of text.split(/\r?\n/)) {
    const t = TITLE.exec(line)
    if (t && title === null) {
      title = t[1].trim()
      continue
    }
    if (DEFERRED_HEADING.test(line)) {
      section = 'deferred'
      continue
    }
    const h = WEEK_HEADING.exec(line)
    if (h) {
      const week: ChecklistWeek = {
        id: h[1] as WeekId,
        heading: h[2].trim(),
        items: [],
      }
      weeks.push(week)
      section = week
      continue
    }
    if (/^##\s+/.test(line)) {
      // Unknown section: items inside it belong to no week
      section = null
      continue
    }
    const i = ITEM.exec(line)
    if (i && section !== null) {
      const item: ChecklistItem = {
        key: i[2] ?? '',
        label: i[3].trim(),
        done: i[1].toLowerCase() === 'x',
      }
      if (section === 'deferred') deferred.push(item)
      else section.items.push(item)
    }
  }
  return { title, weeks, deferred }
}

export function findItem(checklist: Checklist, key: string): ChecklistItem | null {
  for (const week of checklist.weeks) {
    const hit = week.items.find((i) => i.key === key)
    if (hit) return hit
  }
  return null
}

export interface WeekProgress {
  id: WeekId
  done: number
  total: number
}

/** Progress over W1-W4 sections present in the file (Q excluded). */
export function weekProgress(checklist: Checklist): WeekProgress[] {
  return checklist.weeks
    .filter((w) => w.id !== 'Q')
    .map((w) => ({
      id: w.id,
      done: w.items.filter((i) => i.done).length,
      total: w.items.length,
    }))
}

export async function readChecklist(slug: string, month: string): Promise<Result<Checklist>> {
  const file = clientFile(slug, `checklist-${month}.md`)
  if (!file) return malformed(`bad path for ${slug}`)
  const text = await readTextFile(file)
  if (text === null) return absent()
  return { ok: true, data: parseChecklist(text) }
}
