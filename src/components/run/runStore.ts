'use client'

export interface DrawerEvent {
  kind: 'init' | 'text' | 'tool' | 'stderr' | 'denied' | 'raw'
  text: string
}

export interface RunUiState {
  open: boolean
  running: boolean
  key: string | null
  label: string
  clientSlug: string | null
  startedAt: number | null
  events: DrawerEvent[]
  status: string | null
  costUsd: number | null
  turns: number | null
  durationMs: number | null
  error: string | null
  /** Keys with a live run (mirrors the server; buttons disable off this). */
  activeKeys: string[]
}

const PORTFOLIO_KEY = '__portfolio__'
export const keyForClient = (clientSlug?: string | null) => clientSlug ?? PORTFOLIO_KEY

let state: RunUiState = {
  open: false,
  running: false,
  key: null,
  label: '',
  clientSlug: null,
  startedAt: null,
  events: [],
  status: null,
  costUsd: null,
  turns: null,
  durationMs: null,
  error: null,
  activeKeys: [],
}

const listeners = new Set<() => void>()
let onRunFinished: (() => void) | null = null

function set(patch: Partial<RunUiState>) {
  state = { ...state, ...patch }
  for (const fn of listeners) fn()
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getSnapshot(): RunUiState {
  return state
}

/** RunDrawer registers router.refresh here; fires after a run ends ok. */
export function setRunFinishedCallback(fn: (() => void) | null) {
  onRunFinished = fn
}

function pushEvent(event: DrawerEvent) {
  set({ events: [...state.events, event].slice(-400) })
}

function summarizeInput(input: unknown): string {
  if (input === undefined || input === null) return ''
  try {
    const s = JSON.stringify(input)
    return s.length > 90 ? s.slice(0, 90) + '…' : s
  } catch {
    return ''
  }
}

interface AssistantBlock {
  type?: string
  text?: string
  name?: string
  input?: unknown
}

function handleLine(line: string) {
  let obj: Record<string, unknown>
  try {
    obj = JSON.parse(line) as Record<string, unknown>
  } catch {
    pushEvent({ kind: 'raw', text: line.slice(0, 200) })
    return
  }
  if (obj.type === 'lp' && obj.event === 'end') {
    const status = typeof obj.status === 'string' ? obj.status : 'error'
    set({
      running: false,
      status,
      costUsd: typeof obj.cost_usd === 'number' ? obj.cost_usd : null,
      turns: typeof obj.turns === 'number' ? obj.turns : null,
      durationMs: typeof obj.duration_ms === 'number' ? obj.duration_ms : null,
      activeKeys: state.activeKeys.filter((k) => k !== state.key),
    })
    if (status === 'ok') onRunFinished?.()
    return
  }
  if (obj.type === 'lp' && obj.event === 'stderr' && typeof obj.text === 'string') {
    pushEvent({ kind: 'stderr', text: obj.text })
    return
  }
  if (obj.type === 'lp' && obj.event === 'start') return
  if (obj.type === 'system' && obj.subtype === 'init') {
    pushEvent({
      kind: 'init',
      text: `session ${typeof obj.session_id === 'string' ? obj.session_id.slice(0, 8) : '?'} started`,
    })
    return
  }
  if (obj.type === 'assistant') {
    const message = obj.message as { content?: AssistantBlock[] } | undefined
    for (const block of message?.content ?? []) {
      if (block.type === 'text' && block.text?.trim()) {
        pushEvent({ kind: 'text', text: block.text.trim() })
      }
      if (block.type === 'tool_use' && block.name) {
        pushEvent({ kind: 'tool', text: `${block.name} ${summarizeInput(block.input)}` })
      }
    }
    return
  }
  if (obj.type === 'result') {
    const denials = obj.permission_denials
    if (Array.isArray(denials) && denials.length > 0) {
      pushEvent({
        kind: 'denied',
        text: `${denials.length} tool call(s) denied by the allowlist — the action's allowedTools may have a gap`,
      })
    }
  }
}

async function consumeStream(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) if (line.trim()) handleLine(line)
  }
  if (buf.trim()) handleLine(buf)
}

export async function startRun(actionId: string, clientSlug: string | null, label: string) {
  const key = keyForClient(clientSlug)
  set({
    open: true,
    running: true,
    key,
    label,
    clientSlug,
    startedAt: Date.now(),
    events: [],
    status: null,
    costUsd: null,
    turns: null,
    durationMs: null,
    error: null,
    activeKeys: [...new Set([...state.activeKeys, key])],
  })
  try {
    const res = await fetch('/api/run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actionId, clientSlug: clientSlug ?? undefined }),
    })
    if (!res.ok || !res.body) {
      const detail = (await res.json().catch(() => null)) as { error?: string } | null
      set({
        running: false,
        status: 'error',
        error: detail?.error ?? `HTTP ${res.status}`,
        activeKeys: state.activeKeys.filter((k) => k !== key),
      })
      return
    }
    await consumeStream(res.body)
  } catch (e) {
    set({
      running: false,
      status: state.status ?? 'error',
      error: String(e),
      activeKeys: state.activeKeys.filter((k) => k !== key),
    })
  } finally {
    if (state.running) {
      // Stream ended without an lp:end (dev-server restart mid-run, network drop)
      set({ running: false, status: state.status ?? 'error' })
    }
  }
}

export async function cancelRun() {
  if (!state.key) return
  await fetch(`/api/run?key=${encodeURIComponent(state.key)}`, { method: 'DELETE' })
}

export function closeDrawer() {
  set({ open: false })
}

export function openDrawer() {
  set({ open: true })
}

/** On mount: pick up runs that survived a page refresh; poll until they end. */
export async function reattach() {
  try {
    const res = await fetch('/api/run')
    if (!res.ok) return
    const data = (await res.json()) as {
      runs: Array<{ key: string; label: string; clientSlug: string | null; startedAt: number; status: string }>
    }
    const running = data.runs.filter((r) => r.status === 'running')
    set({ activeKeys: running.map((r) => r.key) })
    const first = running[0]
    if (!first || state.running) return
    set({
      open: true,
      running: true,
      key: first.key,
      label: first.label,
      clientSlug: first.clientSlug,
      startedAt: first.startedAt,
      events: [{ kind: 'init', text: 'reattached to a running job' }],
      status: null,
      error: null,
    })
    for (;;) {
      await new Promise((r) => setTimeout(r, 2000))
      const poll = await fetch(`/api/run?key=${encodeURIComponent(first.key)}`)
      if (!poll.ok) break
      const snap = (await poll.json()) as {
        running: boolean
        status: string
        costUsd: number | null
        turns: number | null
        durationMs: number
        lines: string[]
      }
      set({ events: [] })
      for (const line of snap.lines) handleLine(line)
      if (!snap.running) {
        set({
          running: false,
          status: snap.status,
          costUsd: snap.costUsd,
          turns: snap.turns,
          durationMs: snap.durationMs,
          activeKeys: state.activeKeys.filter((k) => k !== first.key),
        })
        if (snap.status === 'ok') onRunFinished?.()
        break
      }
    }
  } catch {
    // reattach is best-effort
  }
}
