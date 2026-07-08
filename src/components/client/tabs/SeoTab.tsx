import { AsOf } from '@/components/ui/AsOf'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import type { ActionContext } from '@/lib/actions/registry'
import { fmtMonth } from '@/lib/format'
import { displaySnapshot } from '@/lib/fs/display'
import type { ClientEntry, Mover } from '@/lib/types'
import clsx from 'clsx'

function MoversTable({ title, movers, direction }: { title: string; movers: Mover[]; direction: 'up' | 'down' }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {movers.length === 0 ? (
        <p className="px-4 py-3 text-[12px] text-muted-foreground">None this month.</p>
      ) : (
        <table className="w-full text-[12.5px]">
          <tbody>
            {movers.map((m) => (
              <tr key={`${m.term}-${m.from}-${m.to}`} className="border-t border-border/60 first:border-t-0">
                <td className="px-4 py-2">
                  <span className="font-medium">{m.term}</span>
                  {m.url && <span className="ml-2 text-[11px] text-muted-foreground">{m.url}</span>}
                </td>
                <td className="px-4 py-2 text-right font-mono whitespace-nowrap">
                  {m.from ?? '—'} →{' '}
                  <span className={clsx('font-semibold', direction === 'up' ? 'text-success' : 'text-destructive')}>
                    {m.to ?? '—'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}

export async function SeoTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  const disp = await displaySnapshot(client.slug)

  if (!disp.month || !disp.current.ok) {
    return (
      <EmptyBlockCard
        title="No snapshot cached yet"
        explainer="Rankings, movers, and tracked-term SERP state come from the monthly W1 snapshot."
        actionId="w1-snapshot"
        actionKind="run"
        actionLabel="Run W1 snapshot"
        ctx={ctx}
        clientSlug={client.slug}
      />
    )
  }

  const snap = disp.current.data
  return (
    <div className="space-y-4">
      {!disp.isCurrent && (
        <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-[12px]">
          Showing {fmtMonth(disp.month)} — no current-month snapshot yet.
        </p>
      )}

      {snap.rankings === null ? (
        <EmptyBlockCard
          title="Rankings unavailable this month"
          explainer="The snapshot recorded rankings as null — the pull failed or was skipped; the delta summary says why. It re-attempts with the next monthly batch."
          ctx={ctx}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <MoversTable title="Movers up" movers={snap.rankings.movers_up} direction="up" />
          <MoversTable title="Movers down" movers={snap.rankings.movers_down} direction="down" />
        </div>
      )}

      <Card>
        <CardTitle aside={<AsOf date={snap.meta.pulled_at} />}>Tracked terms</CardTitle>
        {!snap.tracked_terms || snap.tracked_terms.length === 0 ? (
          <p className="px-4 py-3 text-[12px] text-muted-foreground">
            No tracked-term data in this snapshot.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[12.5px]">
              <thead>
                <tr className="text-left text-[10px] tracking-wider text-muted-foreground uppercase">
                  <th className="px-4 py-2 font-semibold">Term</th>
                  <th className="px-2 py-2 text-right font-semibold">Pos</th>
                  <th className="px-2 py-2 font-semibold">Local pack</th>
                  <th className="px-2 py-2 font-semibold">AI Overview</th>
                  <th className="px-4 py-2 font-semibold">Top 3</th>
                </tr>
              </thead>
              <tbody>
                {snap.tracked_terms.map((t) => (
                  <tr key={t.term} className="border-t border-border/60">
                    <td className="px-4 py-2.5 font-medium">{t.term}</td>
                    <td className="px-2 py-2.5 text-right font-mono">{t.position ?? '—'}</td>
                    <td className="px-2 py-2.5">
                      {t.local_pack?.present ? (
                        <span className="rounded-sm border border-success/40 bg-success/10 px-1.5 py-px font-mono text-[11px] text-success">
                          #{t.local_pack.position ?? '?'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2.5">
                      {t.aio?.present ? (
                        t.aio.client_cited ? (
                          <span className="rounded-sm border border-accent/50 bg-accent/12 px-1.5 py-px text-[11px] font-semibold text-accent">
                            cited
                          </span>
                        ) : (
                          <span
                            className="rounded-sm border border-border bg-muted px-1.5 py-px text-[11px] text-muted-foreground"
                            title={t.aio.cited_domains.join(', ')}
                          >
                            present
                          </span>
                        )
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-[11.5px] text-muted-foreground">
                      {t.top3_domains.join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
