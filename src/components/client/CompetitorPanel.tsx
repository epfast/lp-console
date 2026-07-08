import { AsOf } from '@/components/ui/AsOf'
import { Card, CardTitle } from '@/components/ui/Card'
import { fmtNumber } from '@/lib/format'
import type { Result, SnapshotV1, TrendRow } from '@/lib/types'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

export function CompetitorPanel({
  snapshot,
  trend,
}: {
  snapshot: Result<SnapshotV1>
  trend: Result<TrendRow[]>
}) {
  const snap = snapshot.ok ? snapshot.data : null
  const comp = snap?.competitors ?? null
  const topCited = trend.ok ? trend.data.at(-1)?.top_cited_competitor_domain : null

  return (
    <Card>
      <CardTitle aside={<AsOf date={snap?.meta.pulled_at} />}>Competitors</CardTitle>
      {!comp ? (
        <p className="px-4 py-4 text-[12px] text-muted-foreground">
          Competitor movement derives from the monthly snapshot — none cached yet.
        </p>
      ) : (
        <div className="space-y-3 px-4 py-3">
          {comp.entered_top3.length === 0 && comp.left_top3.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">
              No top-3 movement on tracked terms this month.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {comp.entered_top3.map((m) => (
                <li key={`in-${m.domain}-${m.term}`} className="flex items-start gap-2 text-[12px]">
                  <ArrowUpRight size={13} className="mt-0.5 shrink-0 text-destructive" />
                  <span>
                    <span className="font-medium">{m.domain}</span> entered the top 3 on{' '}
                    <span className="text-muted-foreground">“{m.term}”</span>
                  </span>
                </li>
              ))}
              {comp.left_top3.map((m) => (
                <li key={`out-${m.domain}-${m.term}`} className="flex items-start gap-2 text-[12px]">
                  <ArrowDownRight size={13} className="mt-0.5 shrink-0 text-success" />
                  <span>
                    <span className="font-medium">{m.domain}</span> left the top 3 on{' '}
                    <span className="text-muted-foreground">“{m.term}”</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {comp.gbp.length > 0 && (
            <table className="w-full text-[12px]">
              <thead>
                <tr className="text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                  <th className="py-1 font-semibold">GBP rival</th>
                  <th className="py-1 text-right font-semibold">Rating</th>
                  <th className="py-1 text-right font-semibold">Reviews</th>
                </tr>
              </thead>
              <tbody>
                {comp.gbp.map((g) => (
                  <tr key={g.name} className="border-t border-border/60">
                    <td className="py-1.5 pr-2">{g.name}</td>
                    <td className="py-1.5 text-right font-mono">{g.rating ?? '—'}</td>
                    <td className="py-1.5 text-right font-mono">{fmtNumber(g.review_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {topCited && (
            <p className="border-t border-border/60 pt-2 text-[11.5px] text-muted-foreground">
              Top AI-cited rival: <span className="font-medium text-foreground">{topCited}</span>
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
