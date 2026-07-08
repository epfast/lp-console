import { fmtDate } from '@/lib/format'

/** Every number in the console carries its retrieval date. */
export function AsOf({ date, prefix = 'as of' }: { date: string | null | undefined; prefix?: string }) {
  if (!date) return null
  return (
    <span className="text-[11px] whitespace-nowrap text-muted-foreground" title={date}>
      {prefix} {fmtDate(date)}
    </span>
  )
}
