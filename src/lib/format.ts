const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/** '2026-07' -> 'Jul 2026' */
export function fmtMonth(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month)
  if (!m) return month
  return `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`
}

/** '2026-07-02' (or ISO datetime) -> 'Jul 2, 2026' */
export function fmtDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return iso
  return `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${Number(m[3])}, ${m[1]}`
}

/** '2026-07' -> '2026-06' */
export function prevMonth(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month)
  if (!m) return month
  const y = Number(m[1])
  const mo = Number(m[2])
  return mo === 1
    ? `${y - 1}-12`
    : `${y}-${String(mo - 1).padStart(2, '0')}`
}

export function fmtNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return n.toLocaleString('en-US')
}

export function fmtDelta(n: number | null | undefined): string {
  if (n === null || n === undefined) return ''
  if (n > 0) return `+${n.toLocaleString('en-US')}`
  return n.toLocaleString('en-US')
}

export function fmtUsd(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return `$${n.toFixed(2)}`
}

export function fmtDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—'
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}m ${s % 60}s`
}

/** git@github.com:owner/repo.git or https://... -> https://github.com/owner/repo */
export function repoHttpUrl(repo: string | null): string | null {
  if (!repo) return null
  const ssh = /^git@([^:]+):(.+?)(?:\.git)?$/.exec(repo)
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`
  const https = /^https?:\/\/.+/.exec(repo)
  if (https) return repo.replace(/\.git$/, '')
  return null
}
