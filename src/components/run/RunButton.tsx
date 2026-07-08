'use client'

import { getSnapshot, keyForClient, startRun, subscribe } from '@/components/run/runStore'
import { Play } from 'lucide-react'
import { useSyncExternalStore } from 'react'

export function RunButton({
  actionId,
  clientSlug,
  label,
}: {
  actionId: string
  clientSlug?: string
  label: string
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const key = keyForClient(clientSlug ?? null)
  const busy =
    state.activeKeys.includes(key) ||
    state.activeKeys.includes('__portfolio__') ||
    (key === '__portfolio__' && state.activeKeys.length > 0)

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void startRun(actionId, clientSlug ?? null, label)}
      title={busy ? 'A run is already active' : `claude -p, cwd = clients root`}
      className="inline-flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent/10 px-2.5 py-1 text-[12px] font-semibold text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Play size={13} />
      {label}
    </button>
  )
}
