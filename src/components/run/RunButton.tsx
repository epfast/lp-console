'use client'

import { Play } from 'lucide-react'

/** Stub until the run engine lands: run-kind actions render inert.
 *  Replaced wholesale when /api/run ships. */
export function RunButton({ label }: { actionId: string; clientSlug?: string; label: string }) {
  return (
    <button
      type="button"
      disabled
      title="Run engine not wired yet"
      className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-muted-foreground opacity-60"
    >
      <Play size={13} />
      {label}
    </button>
  )
}
