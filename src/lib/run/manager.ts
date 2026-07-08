import type { ActionDef } from '@/lib/actions/registry'
import { currentMonth, getClientsRoot } from '@/lib/env'
import { killRunTree, runTimeoutMs, spawnClaude } from '@/lib/run/spawn'
import { LINE_BUFFER_MAX, PORTFOLIO_KEY, type RunHandle, type RunStatus } from '@/lib/run/types'
import type { ClientEntry, RunLogEntry } from '@/lib/types'
import { promises as fs } from 'node:fs'
import { randomUUID } from 'node:crypto'
import path from 'node:path'

// Survives HMR in dev: module state moves to globalThis.
const store = globalThis as unknown as { __lpRuns?: Map<string, RunHandle> }

export function getRuns(): Map<string, RunHandle> {
  store.__lpRuns ??= new Map()
  return store.__lpRuns
}

export function keyFor(action: ActionDef, client: ClientEntry | null): string {
  return action.scope === 'portfolio' ? PORTFOLIO_KEY : (client?.slug ?? PORTFOLIO_KEY)
}

export interface ActiveRunInfo {
  key: string
  actionId: string
  label: string
  clientSlug: string | null
  startedAt: number
  status: RunStatus
  costUsd: number | null
  turns: number | null
}

export function describe(handle: RunHandle): ActiveRunInfo {
  return {
    key: handle.key,
    actionId: handle.actionId,
    label: handle.label,
    clientSlug: handle.clientSlug,
    startedAt: handle.startedAt,
    status: handle.status,
    costUsd: handle.costUsd,
    turns: handle.turns,
  }
}

/** One run per client; a portfolio run needs the whole map quiet. */
export function blockers(key: string): ActiveRunInfo[] {
  const running = [...getRuns().values()].filter((h) => h.status === 'running')
  if (key === PORTFOLIO_KEY) return running.map(describe)
  return running.filter((h) => h.key === key || h.key === PORTFOLIO_KEY).map(describe)
}

async function appendRunLog(handle: RunHandle, durationMs: number): Promise<void> {
  const entry: RunLogEntry = {
    ts: new Date().toISOString(),
    run_id: handle.runId,
    action: handle.actionId,
    client: handle.clientSlug,
    session_id: handle.sessionId,
    status: handle.status === 'running' ? 'error' : handle.status,
    cost_usd: handle.costUsd,
    turns: handle.turns,
    duration_ms: durationMs,
    note: null,
  }
  const root = getClientsRoot()
  const file = handle.clientSlug
    ? path.join(root, handle.clientSlug, 'runs.log')
    : path.join(root, 'runs.log')
  try {
    await fs.appendFile(file, JSON.stringify(entry) + '\n', 'utf8')
  } catch {
    // The log line is best-effort; a missing client folder must not crash the stream.
  }
}

function pushLine(handle: RunHandle, line: string): void {
  handle.lines.push(line)
  if (handle.lines.length > LINE_BUFFER_MAX) handle.lines.shift()
  for (const fn of handle.subscribers) fn(line)
}

export function startRun(action: ActionDef, client: ClientEntry | null): RunHandle {
  const key = keyFor(action, client)
  const prompt = action.buildPrompt({
    client: client ?? undefined,
    month: currentMonth(),
    clientsRoot: getClientsRoot(),
  })
  const child = spawnClaude(action, prompt, getClientsRoot())

  const handle: RunHandle = {
    key,
    runId: randomUUID(),
    actionId: action.id,
    label: action.label,
    clientSlug: client?.slug ?? null,
    startedAt: Date.now(),
    status: 'running',
    lines: [],
    sessionId: null,
    costUsd: null,
    turns: null,
    child,
    subscribers: new Set(),
    done: Promise.resolve(),
  }

  let resultSeen = false
  let resultIsError = false

  const timeout = setTimeout(() => {
    if (handle.status === 'running') {
      handle.status = 'timeout'
      killRunTree(child)
    }
  }, runTimeoutMs())

  const inspect = (line: string) => {
    try {
      const obj = JSON.parse(line) as Record<string, unknown>
      if (obj.type === 'system' && obj.subtype === 'init' && typeof obj.session_id === 'string') {
        handle.sessionId = obj.session_id
      }
      if (obj.type === 'result') {
        resultSeen = true
        resultIsError = obj.is_error === true
        if (typeof obj.total_cost_usd === 'number') handle.costUsd = obj.total_cost_usd
        if (typeof obj.num_turns === 'number') handle.turns = obj.num_turns
        if (typeof obj.session_id === 'string') handle.sessionId = obj.session_id
      }
    } catch {
      // non-JSON output line; still streamed
    }
  }

  const lineSplitter = () => {
    let buf = ''
    return (chunk: Buffer, wrap?: (text: string) => string) => {
      buf += chunk.toString('utf8')
      const parts = buf.split(/\r?\n/)
      buf = parts.pop() ?? ''
      for (const part of parts) {
        if (part.trim() === '') continue
        const line = wrap ? wrap(part) : part
        if (!wrap) inspect(part)
        pushLine(handle, line)
      }
    }
  }

  const onStdout = lineSplitter()
  const onStderr = lineSplitter()
  child.stdout?.on('data', (chunk: Buffer) => onStdout(chunk))
  child.stderr?.on('data', (chunk: Buffer) =>
    onStderr(chunk, (text) => JSON.stringify({ type: 'lp', event: 'stderr', text })),
  )

  handle.done = new Promise<void>((resolve) => {
    let finalized = false
    const finalize = async (code: number | null, spawnError?: Error) => {
      if (finalized) return // 'error' and 'close' can both fire
      finalized = true
      clearTimeout(timeout)
      if (spawnError) {
        pushLine(handle, JSON.stringify({ type: 'lp', event: 'stderr', text: String(spawnError) }))
      }
      // cancelRun/timeout pre-set the status; only a still-running handle
      // resolves from the child's outcome.
      if (handle.status === 'running') {
        handle.status = spawnError
          ? 'error'
          : resultSeen
            ? resultIsError
              ? 'error'
              : 'ok'
            : code === 0
              ? 'ok'
              : 'error'
      }
      await appendRunLog(handle, Date.now() - handle.startedAt)
      resolve()
    }
    child.once('error', (err) => void finalize(null, err))
    child.once('close', (code) => void finalize(code))
  })

  getRuns().set(key, handle)
  return handle
}

export function cancelRun(key: string): boolean {
  const handle = getRuns().get(key)
  if (!handle || handle.status !== 'running') return false
  // Mark before the kill lands so the close handler records 'cancelled'.
  handle.status = 'cancelled'
  killRunTree(handle.child)
  return true
}
