import { getAction } from '@/lib/actions/registry'
import { getClient } from '@/lib/fs/registry'
import { blockers, cancelRun, describe, getRuns, keyFor, startRun } from '@/lib/run/manager'
import type { RunHandle } from '@/lib/run/types'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

function ndjsonStream(handle: RunHandle): ReadableStream<Uint8Array> {
  const enc = new TextEncoder()
  let onLine: ((line: string) => void) | null = null
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + '\n'))
      send({
        type: 'lp',
        event: 'start',
        run_id: handle.runId,
        key: handle.key,
        action: handle.actionId,
        client: handle.clientSlug,
        started_at: handle.startedAt,
      })
      // Replay anything the child emitted before we attached, then follow live.
      for (const line of handle.lines) controller.enqueue(enc.encode(line + '\n'))
      onLine = (line) => {
        try {
          controller.enqueue(enc.encode(line + '\n'))
        } catch {
          // reader went away; subscriber is removed in done/cancel
        }
      }
      handle.subscribers.add(onLine)
      void handle.done.then(() => {
        if (onLine) handle.subscribers.delete(onLine)
        try {
          send({
            type: 'lp',
            event: 'end',
            status: handle.status,
            cost_usd: handle.costUsd,
            turns: handle.turns,
            session_id: handle.sessionId,
            duration_ms: Date.now() - handle.startedAt,
          })
          controller.close()
        } catch {
          // already closed by the client
        }
      })
    },
    cancel() {
      // HTTP abort must NOT kill the child — a page refresh mid-run is not a cancel.
      if (onLine) handle.subscribers.delete(onLine)
    },
  })
}

export async function POST(req: Request) {
  let body: { actionId?: string; clientSlug?: string }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 })
  }
  const action = body.actionId ? getAction(body.actionId) : null
  if (!action || action.kind !== 'run') {
    return NextResponse.json({ error: `unknown run action: ${body.actionId}` }, { status: 400 })
  }

  let client = null
  if (action.scope === 'client') {
    client = body.clientSlug ? await getClient(body.clientSlug) : null
    if (!client) {
      return NextResponse.json({ error: 'clientSlug required for this action' }, { status: 400 })
    }
    if (action.appliesTo && !action.appliesTo(client)) {
      return NextResponse.json(
        { error: `${action.label} does not apply to ${client.tier}-tier clients` },
        { status: 400 },
      )
    }
  }

  const key = keyFor(action, client)
  const active = blockers(key)
  if (active.length > 0) {
    return NextResponse.json({ error: 'a run is already active', active }, { status: 409 })
  }

  let handle: RunHandle
  try {
    handle = startRun(action, client)
  } catch (e) {
    // Typical cause: claude binary not found — surface the setup hint.
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }

  return new Response(ndjsonStream(handle), {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  })
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const key = url.searchParams.get('key')
  const runs = getRuns()
  if (!key) {
    return NextResponse.json({
      runs: [...runs.values()].map(describe),
    })
  }
  const handle = runs.get(key)
  if (!handle) return NextResponse.json({ error: 'no run for key' }, { status: 404 })
  return NextResponse.json({
    ...describe(handle),
    running: handle.status === 'running',
    lines: handle.lines,
    durationMs: Date.now() - handle.startedAt,
  })
}

export async function DELETE(req: Request) {
  const url = new URL(req.url)
  const key = url.searchParams.get('key')
  if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 })
  const killed = cancelRun(key)
  if (!killed) return NextResponse.json({ error: 'no running run for key' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
