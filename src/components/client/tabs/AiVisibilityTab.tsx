import { TrendChart } from '@/components/charts/TrendChart'
import { Markdown } from '@/components/markdown/Markdown'
import { AsOf } from '@/components/ui/AsOf'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import type { ActionContext } from '@/lib/actions/registry'
import { fmtMonth } from '@/lib/format'
import { displaySnapshot } from '@/lib/fs/display'
import { latestDataDocMonth, readDoc } from '@/lib/fs/docs'
import { readTrend } from '@/lib/fs/trend'
import type { ClientEntry } from '@/lib/types'

export async function AiVisibilityTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  if (client.tier !== 'authority') {
    return (
      <EmptyBlockCard
        title="AI visibility tracking is an authority-tier feature"
        explainer="The monthly visibility routine measures AI Overview and ChatGPT presence and appends the trend CSV for authority clients. Quarterly ai-visibility-audit runs are the upsell artifact for this tier."
        ctx={ctx}
      />
    )
  }

  const [trend, disp, evidenceMonth] = await Promise.all([
    readTrend(client.slug),
    displaySnapshot(client.slug),
    latestDataDocMonth(client.slug, 'ai-visibility.md'),
  ])

  if (!trend.ok) {
    return (
      <EmptyBlockCard
        title={trend.reason === 'malformed' ? 'Trend CSV is unreadable' : 'No visibility trend yet'}
        explainer={
          trend.reason === 'malformed'
            ? (trend.message ?? 'visibility-trend.csv does not match the contract columns.')
            : 'The monthly visibility routine appends one row per month to 05-reports/visibility-trend.csv — the dashboard data layer.'
        }
        actionId="visibility-trend"
        actionKind="run"
        actionLabel="Run visibility routine"
        ctx={ctx}
        clientSlug={client.slug}
      />
    )
  }

  const rows = trend.data
  const latest = rows.at(-1)
  const snap = disp.current.ok ? disp.current.data : null
  const mentions = snap?.ai?.new_mentions ?? []
  const evidence = evidenceMonth ? await readDoc(client.slug, `ai-visibility-${evidenceMonth}`) : null

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle
          aside={
            latest ? (
              <span className="text-[11px] text-muted-foreground">
                through {fmtMonth(latest.month)}
              </span>
            ) : undefined
          }
        >
          AI mentions by month
        </CardTitle>
        <div className="px-4 pt-3 pb-1">
          <TrendChart rows={rows} />
        </div>
        {latest && (
          <p className="border-t border-border px-4 py-2 text-[12px] text-muted-foreground">
            {fmtMonth(latest.month)}:{' '}
            <span className="font-mono font-medium text-foreground">
              {latest.queries_with_brand_present} of {latest.queries_total}
            </span>{' '}
            tracked buyer questions show the brand · top cited rival:{' '}
            <span className="font-medium text-foreground">{latest.top_cited_competitor_domain || '—'}</span>
          </p>
        )}
      </Card>

      <Card>
        <CardTitle>Trend rows</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[12.5px]">
            <thead>
              <tr className="text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-2 font-semibold">Month</th>
                <th className="px-2 py-2 text-right font-semibold">AIO</th>
                <th className="px-2 py-2 text-right font-semibold">ChatGPT</th>
                <th className="px-2 py-2 text-right font-semibold">Present</th>
                <th className="px-4 py-2 font-semibold">Top cited rival</th>
                <th className="px-4 py-2 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().slice(0, 6).map((r) => (
                <tr key={r.month} className="border-t border-border/60">
                  <td className="px-4 py-2 font-mono">{r.month}</td>
                  <td className="px-2 py-2 text-right font-mono">{r.mentions_google_aio}</td>
                  <td className="px-2 py-2 text-right font-mono">{r.mentions_chatgpt}</td>
                  <td className="px-2 py-2 text-right font-mono">
                    {r.queries_with_brand_present}/{r.queries_total}
                  </td>
                  <td className="px-4 py-2 text-[11.5px] text-muted-foreground">
                    {r.top_cited_competitor_domain || '—'}
                  </td>
                  <td className="px-4 py-2 text-[11.5px] text-muted-foreground">{r.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {mentions.length > 0 && (
        <Card>
          <CardTitle aside={<AsOf date={snap?.meta.pulled_at} />}>New mentions</CardTitle>
          <ul className="divide-y divide-border/60">
            {mentions.map((m, i) => (
              <li key={i} className="px-4 py-2.5 text-[12.5px]">
                <p>
                  <span className="rounded-sm border border-accent/50 bg-accent/12 px-1.5 py-px text-[10px] font-semibold text-accent uppercase">
                    {m.platform}
                  </span>
                  <span className="ml-2 font-medium">“{m.query}”</span>
                </p>
                {m.excerpt && <p className="mt-1 text-muted-foreground italic">{m.excerpt}</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {evidence?.ok && (
        <Card>
          <CardTitle>Evidence — {fmtMonth(evidenceMonth!)}</CardTitle>
          <div className="px-4 py-3">
            <Markdown>{evidence.data.markdown}</Markdown>
          </div>
        </Card>
      )}
    </div>
  )
}
