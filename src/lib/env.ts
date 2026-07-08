import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Blank env values are treated as unset so .env.local can override
 *  .env.development's fixture defaults with `LP_TODAY=` (empty). */
function fromEnv(name: string): string | undefined {
  const v = process.env[name]
  if (v === undefined) return undefined
  const t = v.trim()
  return t === '' ? undefined : t
}

export function expandHome(p: string): string {
  if (p === '~') return os.homedir()
  if (p.startsWith('~/') || p.startsWith('~\\')) {
    return path.join(os.homedir(), p.slice(2))
  }
  return p
}

/** Absolute clients root. Relative values (the committed fixture default)
 *  resolve from the repo root; `~` expands to the home directory. */
export function getClientsRoot(): string {
  const raw = fromEnv('LP_CLIENTS_ROOT')
  const p = raw ? expandHome(raw) : path.join(os.homedir(), 'lp-clients')
  return path.resolve(process.cwd(), p)
}

export function isFixtureRoot(root: string = getClientsRoot()): boolean {
  return root.startsWith(path.resolve(process.cwd(), 'fixtures'))
}

/** lp-skills repo, for doctor checks and action source links. */
export function getSkillsRoot(): string | null {
  const raw = fromEnv('LP_SKILLS_ROOT')
  if (raw) return path.resolve(process.cwd(), expandHome(raw))
  const sibling = path.resolve(process.cwd(), '..', 'lp-skills')
  return fs.existsSync(sibling) ? sibling : null
}

/** Feed-rule clock. LP_TODAY (ISO date) freezes it for the fixture; parsed at
 *  local noon so the calendar day survives timezone conversion. */
export function getToday(): Date {
  const raw = fromEnv('LP_TODAY')
  if (raw) {
    const d = new Date(`${raw}T12:00:00`)
    if (!Number.isNaN(d.getTime())) return d
  }
  return new Date()
}

export function monthOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function currentMonth(): string {
  return monthOf(getToday())
}

/** Home-relative display form of a path (for the header root badge). */
export function displayPath(p: string): string {
  const home = os.homedir()
  if (p.startsWith(home)) return '~' + p.slice(home.length).replaceAll('\\', '/')
  const repoRelative = path.relative(process.cwd(), p)
  if (repoRelative && !repoRelative.startsWith('..')) {
    return repoRelative.replaceAll('\\', '/')
  }
  return p.replaceAll('\\', '/')
}
