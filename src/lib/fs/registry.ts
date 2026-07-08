import { getClientsRoot } from '@/lib/env'
import { readTextFile } from '@/lib/fs/io'
import { absent, malformed, type ClientEntry, type Result, type Tier } from '@/lib/types'
import path from 'node:path'
import { cache } from 'react'

const TIERS: Tier[] = ['foundation', 'growth', 'authority']

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null
}

function toEntry(raw: unknown): ClientEntry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const name = str(r.name)
  const folder = str(r.folder)
  if (!name || !folder) return null
  const tier = TIERS.includes(r.tier as Tier) ? (r.tier as Tier) : 'foundation'
  const qm = typeof r.quarter_marker_month === 'number' &&
    r.quarter_marker_month >= 1 && r.quarter_marker_month <= 3
      ? r.quarter_marker_month
      : null
  return {
    name,
    active: r.active !== false,
    tier,
    industry: str(r.industry),
    domain: str(r.domain),
    repo: str(r.repo),
    folder,
    location_name: str(r.location_name),
    brand: str(r.brand),
    gbp_name: str(r.gbp_name),
    tracked_terms: Array.isArray(r.tracked_terms)
      ? r.tracked_terms.filter((t): t is string => typeof t === 'string')
      : [],
    quarter_marker_month: qm,
    slug: path.basename(folder.replaceAll('\\', '/')),
  }
}

export async function readRegistryFrom(root: string): Promise<Result<ClientEntry[]>> {
  const text = await readTextFile(path.join(root, 'clients.json'))
  if (text === null) return absent()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (e) {
    return malformed(`clients.json is not valid JSON: ${(e as Error).message}`)
  }
  const clients = (parsed as Record<string, unknown> | null)?.clients
  if (!Array.isArray(clients)) {
    return malformed('clients.json has no "clients" array')
  }
  return {
    ok: true,
    data: clients.map(toEntry).filter((c): c is ClientEntry => c !== null),
  }
}

/** Per-request memo: every screen section reads the registry. */
export const readRegistry = cache((): Promise<Result<ClientEntry[]>> => {
  return readRegistryFrom(getClientsRoot())
})

export async function getClient(slug: string): Promise<ClientEntry | null> {
  const reg = await readRegistry()
  if (!reg.ok) return null
  return reg.data.find((c) => c.slug === slug) ?? null
}

export async function activeClients(): Promise<ClientEntry[]> {
  const reg = await readRegistry()
  if (!reg.ok) return []
  return reg.data.filter((c) => c.active)
}
