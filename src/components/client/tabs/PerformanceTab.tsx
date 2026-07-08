import { AsOf } from '@/components/ui/AsOf'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import { StatTile } from '@/components/ui/StatTile'
import type { ActionContext } from '@/lib/actions/registry'
import { fmtMonth } from '@/lib/format'
import { readLatestLighthouse } from '@/lib/fs/lighthouse'
import type { ClientEntry } from '@/lib/types'
import clsx from 'clsx'

function score(n: number | null): string {
  return n === null ? '—' : String(n)
}

function ScoreCell({ value }: { value: number | null }) {
  return (
    <td
      className={clsx(
        'px-2 py-2 text-right font-mono',
        value !== null && value >= 90 && 'text-success',
        value !== null && value >= 50 && value < 90 && 'text-warning',
        value !== null && value < 50 && 'text-destructive',
      )}
    >
      {score(value)}
    </td>
  )
}

export async function PerformanceTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  const lighthouse = await readLatestLighthouse(client.slug)

  if (!lighthouse.ok) {
    return (
      <EmptyBlockCard
        title="No Lighthouse data yet"
        explainer="site-performance-audit writes data/<month>/lighthouse.json on the quarterly overlay cadence (lab CWV via on_page_lighthouse)."
        actionId="quarterly-pack"
        actionKind="copy"
        actionLabel="Copy audit prompts"
        ctx={ctx}
        clientSlug={client.slug}
      />
    )
  }

  const { pages, month, pulled_at } = lighthouse.data
  const home = pages[0]

  return (
    <div className="space-y-4">
      {home && (
        <div className="grid gap-3 sm:grid-cols-4">
          <StatTile label="Performance" value={score(home.performance)} asOf={pulled_at} />
          <StatTile label="Accessibility" value={score(home.accessibility)} asOf={pulled_at} />
          <StatTile label="Best practices" value={score(home.best_practices)} asOf={pulled_at} />
          <StatTile label="SEO" value={score(home.seo)} asOf={pulled_at} />
        </div>
      )}
      <Card>
        <CardTitle aside={<AsOf date={pulled_at} prefix={`${fmtMonth(month)} audit ·`} />}>
          Pages
        </CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[12.5px]">
            <thead>
              <tr className="text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-2 font-semibold">URL</th>
                <th className="px-2 py-2 text-right font-semibold">Perf</th>
                <th className="px-2 py-2 text-right font-semibold">A11y</th>
                <th className="px-2 py-2 text-right font-semibold">BP</th>
                <th className="px-2 py-2 text-right font-semibold">SEO</th>
                <th className="px-2 py-2 text-right font-semibold">LCP</th>
                <th className="px-2 py-2 text-right font-semibold">CLS</th>
                <th className="px-4 py-2 text-right font-semibold">INP</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.url} className="border-t border-border/60">
                  <td className="max-w-[260px] truncate px-4 py-2 font-medium" title={p.url}>
                    {p.url.replace(/^https?:\/\/[^/]+/, '') || '/'}
                  </td>
                  <ScoreCell value={p.performance} />
                  <ScoreCell value={p.accessibility} />
                  <ScoreCell value={p.best_practices} />
                  <ScoreCell value={p.seo} />
                  <td className="px-2 py-2 text-right font-mono">
                    {p.lcp_ms !== null ? `${(p.lcp_ms / 1000).toFixed(1)}s` : '—'}
                  </td>
                  <td className="px-2 py-2 text-right font-mono">{p.cls ?? '—'}</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {p.inp_ms !== null ? `${p.inp_ms}ms` : '—'}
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
