import { clientFile } from '@/lib/fs/paths'
import { listDir } from '@/lib/fs/io'
import type { ReportFile } from '@/lib/types'

const REPORT = /^(\d{4}-\d{2})-report\.(md|pdf)$/i

/** Reports grouped by month, newest first. */
export async function listReports(slug: string): Promise<ReportFile[]> {
  const dir = clientFile(slug, '05-reports')
  if (!dir) return []
  const byMonth = new Map<string, ReportFile>()
  for (const name of await listDir(dir)) {
    const m = REPORT.exec(name)
    if (!m) continue
    const month = m[1]
    const entry = byMonth.get(month) ?? { month, mdPath: null, pdfPath: null }
    if (m[2].toLowerCase() === 'md') entry.mdPath = `05-reports/${name}`
    else entry.pdfPath = `05-reports/${name}`
    byMonth.set(month, entry)
  }
  return [...byMonth.values()].sort((a, b) => b.month.localeCompare(a.month))
}
