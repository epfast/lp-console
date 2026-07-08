'use client'

import {
  cancelRun, closeDrawer, getSnapshot, openDrawer, reattach,
  setRunFinishedCallback, subscribe,
} from '@/components/run/runStore'
import { fmtDuration, fmtUsd } from '@/lib/format'
import clsx from 'clsx'
import { Loader2, Square, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

function Elapsed({ since }: { since: number }) {
  const [elapsedMs, setElapsedMs] = useState<number | null>(null)
  useEffect(() => {
    const update = () => setElapsedMs(Date.now() - since)
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [since])
  if (elapsedMs === null) return null
  return <span className="font-mono text-[11px]">{fmtDuration(elapsedMs)}</span>
}

const STATUS_STYLE: Record<string, string> = {
  ok: 'text-success',
  error: 'text-destructive',
  cancelled: 'text-muted-foreground',
  timeout: 'text-warning',
}

export function RunDrawer() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const router = useRouter()
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setRunFinishedCallback(() => router.refresh())
    void reattach()
    return () => setRunFinishedCallback(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [state.events.length])

  if (!state.open) {
    if (state.running) {
      return (
        <button
          type="button"
          onClick={openDrawer}
          className="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-card px-4 py-2 text-[12.5px] font-semibold shadow-(--shadow-drawer)"
        >
          <Loader2 size={14} className="animate-spin text-accent" />
          {state.label} running…
        </button>
      )
    }
    return null
  }

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-border bg-card shadow-(--shadow-drawer)">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        {state.running ? (
          <Loader2 size={15} className="shrink-0 animate-spin text-accent" />
        ) : (
          <span
            className={clsx('size-2.5 shrink-0 rounded-full', {
              'bg-success': state.status === 'ok',
              'bg-destructive': state.status === 'error',
              'bg-warning': state.status === 'timeout',
              'bg-muted-foreground': state.status === 'cancelled',
            })}
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">{state.label}</p>
          <p className="text-[11px] text-muted-foreground">
            {state.clientSlug ?? 'portfolio'}
            {state.startedAt && state.running && (
              <>
                {' · '}
                <Elapsed since={state.startedAt} />
              </>
            )}
          </p>
        </div>
        {state.running && (
          <button
            type="button"
            onClick={() => void cancelRun()}
            className="inline-flex items-center gap-1 rounded-md border border-destructive/40 px-2 py-1 text-[11px] font-semibold text-destructive transition hover:bg-destructive/10"
          >
            <Square size={11} /> Cancel
          </button>
        )}
        <button
          type="button"
          onClick={closeDrawer}
          aria-label="Close run log"
          className="rounded-md p-1 text-muted-foreground transition hover:text-foreground"
        >
          <X size={15} />
        </button>
      </header>

      <div ref={bodyRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {state.error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-[12px]">
            {state.error}
          </p>
        )}
        {state.events.map((event, i) => {
          if (event.kind === 'tool') {
            return (
              <p key={i} className="rounded-sm bg-muted px-2 py-1 font-mono text-[11px] break-all text-muted-foreground">
                {event.text}
              </p>
            )
          }
          if (event.kind === 'stderr' || event.kind === 'raw') {
            return (
              <p key={i} className="font-mono text-[11px] break-all text-muted-foreground/70">
                {event.text}
              </p>
            )
          }
          if (event.kind === 'init') {
            return (
              <p key={i} className="font-mono text-[11px] text-muted-foreground">
                {event.text}
              </p>
            )
          }
          if (event.kind === 'denied') {
            return (
              <p key={i} className="rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-[12px]">
                {event.text}
              </p>
            )
          }
          return (
            <p key={i} className="text-[12.5px] leading-relaxed whitespace-pre-wrap">
              {event.text}
            </p>
          )
        })}
        {state.running && state.events.length === 0 && (
          <p className="text-[12px] text-muted-foreground">Starting claude…</p>
        )}
      </div>

      {!state.running && state.status && (
        <footer className="border-t border-border px-4 py-2.5 text-[12px]">
          <span className={clsx('font-semibold uppercase', STATUS_STYLE[state.status])}>
            {state.status}
          </span>
          <span className="ml-3 font-mono text-muted-foreground">
            {fmtUsd(state.costUsd)}
            {state.turns !== null && ` · ${state.turns} turns`}
            {state.durationMs !== null && ` · ${fmtDuration(state.durationMs)}`}
          </span>
        </footer>
      )}
    </div>
  )
}
