import clsx from 'clsx'
import type { Severity } from '@/lib/types'

const SEVERITY_CLASSES: Record<Severity, string> = {
  action: 'bg-accent/12 text-accent border-accent/30',
  warn: 'bg-warning/12 text-warning border-warning/30',
  info: 'bg-muted text-muted-foreground border-border',
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-sm border px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase',
        SEVERITY_CLASSES[severity],
      )}
    >
      {severity}
    </span>
  )
}

export function CountBadge({ count }: { count: number }) {
  if (count === 0) {
    return <span className="text-[13px] text-muted-foreground">—</span>
  }
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 font-mono text-[11px] font-semibold text-accent-foreground">
      {count}
    </span>
  )
}
