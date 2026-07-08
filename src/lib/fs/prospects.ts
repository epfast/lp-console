import { getClientsRoot } from '@/lib/env'
import { listDir, readTextFile } from '@/lib/fs/io'
import { absent, malformed, type ProspectEntry, type Result } from '@/lib/types'
import path from 'node:path'

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null
}

export async function readQueue(): Promise<Result<ProspectEntry[]>> {
  const file = path.join(getClientsRoot(), '_prospects', 'queue.json')
  const text = await readTextFile(file)
  if (text === null) return absent()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (e) {
    return malformed(`queue.json is not valid JSON: ${(e as Error).message}`)
  }
  const queue = (parsed as Record<string, unknown> | null)?.queue
  if (!Array.isArray(queue)) return malformed('queue.json has no "queue" array')
  const entries: ProspectEntry[] = []
  for (const raw of queue) {
    if (typeof raw !== 'object' || raw === null) continue
    const r = raw as Record<string, unknown>
    const domain = str(r.domain)
    if (!domain) continue
    entries.push({
      domain,
      company: str(r.company),
      segment: str(r.segment),
      source: str(r.source),
      status: str(r.status) ?? 'queued',
      added: str(r.added),
      briefed: str(r.briefed),
    })
  }
  return { ok: true, data: entries }
}

/** Brief files in _prospects/inbox, by domain filename. */
export async function listBriefs(): Promise<string[]> {
  const dir = path.join(getClientsRoot(), '_prospects', 'inbox')
  return (await listDir(dir)).filter((n) => n.toLowerCase().endsWith('.md'))
}
