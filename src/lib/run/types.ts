import type { ChildProcess } from 'node:child_process'

export type RunStatus = 'running' | 'ok' | 'error' | 'cancelled' | 'timeout'

export interface RunHandle {
  /** Concurrency key: client slug or '__portfolio__'. */
  key: string
  runId: string
  actionId: string
  label: string
  clientSlug: string | null
  startedAt: number
  status: RunStatus
  /** Raw NDJSON lines (child events + injected lp lines), ring-buffered. */
  lines: string[]
  sessionId: string | null
  costUsd: number | null
  turns: number | null
  child: ChildProcess
  subscribers: Set<(line: string) => void>
  /** Resolves when the child exits and the log line is written. */
  done: Promise<void>
}

export const PORTFOLIO_KEY = '__portfolio__'
export const LINE_BUFFER_MAX = 500
