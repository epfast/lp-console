import { AsOf } from '@/components/ui/AsOf'
import { fmtDelta } from '@/lib/format'
import clsx from 'clsx'

export function StatTile({
  label,
  value,
  delta,
  suffix,
  asOf,
}: {
  label: string
  value: string
  /** Month-over-month change; colored by sign. */
  delta?: number | null
  suffix?: string
  asOf?: string | null
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-(--shadow-card)">
      <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-1.5 flex items-baseline gap-2">
        <span className="font-mono text-[22px] leading-none font-medium tracking-tight">
          {value}
        </span>
        {suffix && <span className="text-[12px] text-muted-foreground">{suffix}</span>}
        {delta !== undefined && delta !== null && delta !== 0 && (
          <span
            className={clsx(
              'font-mono text-[12px] font-medium',
              delta > 0 ? 'text-success' : 'text-destructive',
            )}
          >
            {fmtDelta(delta)}
          </span>
        )}
      </p>
      {asOf !== undefined && (
        <p className="mt-1.5">
          <AsOf date={asOf} />
        </p>
      )}
    </div>
  )
}
