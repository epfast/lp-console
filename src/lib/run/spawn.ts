import type { ActionDef } from '@/lib/actions/registry'
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const BASE_TOOLS = ['Read', 'Glob', 'Grep', 'Skill']

export interface ResolvedBin {
  bin: string
  /** .cmd shims cannot be spawned directly on Windows; go through cmd.exe. */
  viaCmd: boolean
}

let cachedBin: ResolvedBin | null = null

/** LP_CLAUDE_BIN wins; else resolve from PATH. An npm .cmd shim is unwrapped
 *  to the native claude.exe beside it when present. */
export function resolveClaudeBin(): ResolvedBin {
  if (cachedBin) return cachedBin
  const fromEnv = process.env.LP_CLAUDE_BIN?.trim()
  if (fromEnv) {
    if (!fs.existsSync(fromEnv)) {
      throw new Error(`LP_CLAUDE_BIN points at a missing file: ${fromEnv}`)
    }
    return (cachedBin = { bin: fromEnv, viaCmd: fromEnv.toLowerCase().endsWith('.cmd') })
  }
  let results: string[] = []
  try {
    const cmd = process.platform === 'win32' ? 'where.exe' : 'which'
    results = execFileSync(cmd, ['claude'], { encoding: 'utf8' })
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
  } catch {
    // fall through to the error below
  }
  if (results.length === 0) {
    throw new Error('claude CLI not found on PATH. Install it or set LP_CLAUDE_BIN in .env.local.')
  }
  if (process.platform !== 'win32') {
    return (cachedBin = { bin: results[0], viaCmd: false })
  }
  // `where` lists every shim; the extensionless sh script is unspawnable on
  // Windows. Prefer a real .exe, then the native binary an npm shim wraps,
  // then cmd.exe-launching the .cmd shim.
  const exeOnPath = results.find((r) => r.toLowerCase().endsWith('.exe'))
  if (exeOnPath) return (cachedBin = { bin: exeOnPath, viaCmd: false })
  for (const r of results) {
    const exe = path.join(
      path.dirname(r),
      'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe',
    )
    if (fs.existsSync(exe)) return (cachedBin = { bin: exe, viaCmd: false })
  }
  const cmdShim = results.find((r) => r.toLowerCase().endsWith('.cmd'))
  if (cmdShim) return (cachedBin = { bin: cmdShim, viaCmd: true })
  throw new Error(
    `claude on PATH has no spawnable form (found: ${results.join(', ')}). Set LP_CLAUDE_BIN to the claude.exe path.`,
  )
}

export function mcpServerName(): string {
  return process.env.LP_MCP_SERVER_NAME?.trim() || 'DataForSEO'
}

export function buildAllowedTools(action: ActionDef): string[] {
  const tools = [...BASE_TOOLS, ...(action.allowedTools ?? [])]
  if (action.needsMcp) tools.push(`mcp__${mcpServerName()}__*`)
  return tools
}

export function buildArgs(action: ActionDef): string[] {
  const model = action.model ?? process.env.LP_RUN_MODEL?.trim() ?? 'sonnet'
  const budget = action.maxBudgetUsd ?? 3
  const args = [
    '-p',
    '--output-format', 'stream-json',
    '--verbose',
    '--model', model,
    '--max-budget-usd', String(budget),
    '--permission-mode', 'dontAsk',
  ]
  const tools = buildAllowedTools(action)
  if (tools.length > 0) args.push('--allowedTools', tools.join(','))
  return args
}

export function runTimeoutMs(): number {
  const raw = Number(process.env.LP_RUN_TIMEOUT_MS)
  return Number.isFinite(raw) && raw > 0 ? raw : 15 * 60 * 1000
}

/** Spawn claude headless with the prompt on stdin (no argv quoting hazards).
 *  cwd is always the clients root; client scoping lives in the prompt. */
export function spawnClaude(action: ActionDef, prompt: string, cwd: string): ChildProcess {
  const { bin, viaCmd } = resolveClaudeBin()
  const args = buildArgs(action)
  const child = viaCmd
    ? spawn('cmd.exe', ['/d', '/s', '/c', bin, ...args], {
        cwd,
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
    : spawn(bin, args, {
        cwd,
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
  child.stdin?.write(prompt)
  child.stdin?.end()
  return child
}

/** Kill the whole tree — claude spawns MCP subprocesses. */
export function killRunTree(child: ChildProcess): void {
  if (process.platform === 'win32' && child.pid) {
    spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
  } else {
    child.kill('SIGKILL')
  }
}
