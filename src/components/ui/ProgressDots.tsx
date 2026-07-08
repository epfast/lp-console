import type { WeekProgress } from '@/lib/fs/checklist'
import clsx from 'clsx'

/** W1-W4 chips: filled = week complete, amber ring = in progress, muted = untouched. */
export function ProgressDots({ progress }: { progress: WeekProgress[] | null }) {
  if (progress === null) {
    return (
      <span className="inline-flex items-center rounded-sm border border-dashed border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
        not started
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1">
      {progress.map((w) => {
        const complete = w.total > 0 && w.done === w.total
        const started = w.done > 0 && !complete
        return (
          <span
            key={w.id}
            title={`${w.id}: ${w.done}/${w.total}`}
            className={clsx(
              'grid h-5 min-w-6 place-items-center rounded-sm border px-1 font-mono text-[10px]',
              complete && 'border-success/40 bg-success/15 text-success',
              started && 'border-accent/50 bg-accent/10 text-accent',
              !complete && !started && 'border-border text-muted-foreground',
            )}
          >
            {w.id}
          </span>
        )
      })}
    </span>
  )
}
