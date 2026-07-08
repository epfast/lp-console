import { AsOf } from '@/components/ui/AsOf'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import { StatTile } from '@/components/ui/StatTile'
import type { ActionContext } from '@/lib/actions/registry'
import { fmtNumber } from '@/lib/format'
import { displaySnapshot } from '@/lib/fs/display'
import type { ClientEntry } from '@/lib/types'

export async function SearchConsoleTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  const disp = await displaySnapshot(client.slug)
  const gsc = disp.current.ok ? disp.current.data.gsc : null

  if (!gsc) {
    return (
      <EmptyBlockCard
        title="Search Console"
        explainer="Produced by the analytics CLI — not set up yet. The gsc block (totals plus the target-query table) is pinned in the data contract; this tab lights up the month the CLI ships."
        ctx={ctx}
      />
    )
  }

  const pulledAt = disp.current.ok ? disp.current.data.meta.pulled_at : null
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Impressions" value={fmtNumber(gsc.totals.impressions)} asOf={pulledAt} />
        <StatTile label="Clicks" value={fmtNumber(gsc.totals.clicks)} asOf={pulledAt} />
        <StatTile
          label="Avg position"
          value={gsc.totals.position != null ? gsc.totals.position.toFixed(1) : '—'}
          asOf={pulledAt}
        />
      </div>
      <Card>
        <CardTitle aside={<AsOf date={pulledAt} />}>Target queries</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[12.5px]">
            <thead>
              <tr className="text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-2 font-semibold">Query</th>
                <th className="px-2 py-2 font-semibold">Page</th>
                <th className="px-2 py-2 text-right font-semibold">Impr.</th>
                <th className="px-2 py-2 text-right font-semibold">Clicks</th>
                <th className="px-4 py-2 text-right font-semibold">Pos</th>
              </tr>
            </thead>
            <tbody>
              {gsc.target_queries.map((q) => (
                <tr key={q.query} className="border-t border-border/60">
                  <td className="px-4 py-2 font-medium">{q.query}</td>
                  <td className="px-2 py-2 text-[11.5px] text-muted-foreground">{q.page ?? '—'}</td>
                  <td className="px-2 py-2 text-right font-mono">{fmtNumber(q.impressions)}</td>
                  <td className="px-2 py-2 text-right font-mono">{fmtNumber(q.clicks)}</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {q.position != null ? q.position.toFixed(1) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
