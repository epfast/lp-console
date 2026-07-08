import { getClientsRoot } from '@/lib/env'
import { clientFile } from '@/lib/fs/paths'
import { readTextFile } from '@/lib/fs/io'
import type { RunLogEntry } from '@/lib/types'
import path from 'node:path'

function parseLines(text: string): RunLogEntry[] {
  const entries: RunLogEntry[] = []
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue
    try {
      const raw = JSON.parse(line) as Record<string, unknown>
      if (typeof raw !== 'object' || raw === null) continue
      entries.push({
        ts: typeof raw.ts === 'string' ? raw.ts : '',
        run_id: typeof raw.run_id === 'string' ? raw.run_id : '',
        action: typeof raw.action === 'string' ? raw.action : '',
        client: typeof raw.client === 'string' ? raw.client : null,
        session_id: typeof raw.session_id === 'string' ? raw.session_id : null,
        status: typeof raw.status === 'string' ? raw.status : 'unknown',
        cost_usd: typeof raw.cost_usd === 'number' ? raw.cost_usd : null,
        turns: typeof raw.turns === 'number' ? raw.turns : null,
        duration_ms: typeof raw.duration_ms === 'number' ? raw.duration_ms : null,
        note: typeof raw.note === 'string' ? raw.note : null,
      })
    } catch {
      // tolerate bad lines
    }
  }
  return entries.reverse() // newest first
}

export async function readClientRuns(slug: string): Promise<RunLogEntry[]> {
  const file = clientFile(slug, 'runs.log')
  if (!file) return []
  const text = await readTextFile(file)
  return text === null ? [] : parseLines(text)
}

export async function readPortfolioRuns(): Promise<RunLogEntry[]> {
  const text = await readTextFile(path.join(getClientsRoot(), 'runs.log'))
  return text === null ? [] : parseLines(text)
}
