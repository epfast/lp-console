import { CountBadge } from '@/components/ui/Badge'
import { ProgressDots } from '@/components/ui/ProgressDots'
import { TierDot } from '@/components/ui/TierDot'
import type { WeekProgress } from '@/lib/fs/checklist'
import { fmtDate } from '@/lib/format'
import { alertCount } from '@/lib/feed/rules'
import type { ClientEntry, FeedCard } from '@/lib/types'
import Link from 'next/link'

export interface PortfolioRow {
  client: ClientEntry
  cards: FeedCard[]
  progress: WeekProgress[] | null
  /** pulled_at of the latest cached snapshot, any month. */
  snapshotAsOf: string | null
}

export function PortfolioTable({ rows }: { rows: PortfolioRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-(--shadow-card)">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border">
            {['Client', 'Month', 'Alerts', 'Snapshot', 'Next action'].map((h) => (
              <th
                key={h}
                className="px-4 py-2.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ client, cards, progress, snapshotAsOf }) => {
            const next = cards[0]
            return (
              <tr
                key={client.slug}
                className="border-b border-border/60 transition last:border-b-0 hover:bg-muted/40"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <TierDot tier={client.tier} />
                    <div>
                      <Link
                        href={`/clients/${client.slug}/overview`}
                        className="text-[14px] font-semibold hover:text-accent"
                      >
                        {client.name}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {client.tier}
                        {client.industry ? ` · ${client.industry}` : ''}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <ProgressDots progress={progress} />
                </td>
                <td className="px-4 py-3">
                  <CountBadge count={alertCount(cards)} />
                </td>
                <td className="px-4 py-3 font-mono text-[12px] text-muted-foreground">
                  {snapshotAsOf ? fmtDate(snapshotAsOf) : '—'}
                </td>
                <td className="px-4 py-3">
                  {next ? (
                    <Link
                      href={`/clients/${client.slug}/overview`}
                      className="text-[13px] font-medium hover:text-accent"
                    >
                      {next.title}
                    </Link>
                  ) : (
                    <span className="text-[13px] text-muted-foreground">All clear</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
