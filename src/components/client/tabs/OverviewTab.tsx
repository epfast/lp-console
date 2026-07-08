import { ChecklistCard } from '@/components/client/ChecklistCard'
import { Markdown } from '@/components/markdown/Markdown'
import { AsOf } from '@/components/ui/AsOf'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import { StatTile } from '@/components/ui/StatTile'
import type { ActionContext } from '@/lib/actions/registry'
import { currentMonth } from '@/lib/env'
import { fmtDate, fmtMonth, fmtNumber } from '@/lib/format'
import { readChangelog } from '@/lib/fs/changelog'
import { readChecklist } from '@/lib/fs/checklist'
import { displaySnapshot } from '@/lib/fs/display'
import { readDoc } from '@/lib/fs/docs'
import type { ClientEntry } from '@/lib/types'

function delta(cur: number | null | undefined, prev: number | null | undefined): number | null {
  if (cur === null || cur === undefined || prev === null || prev === undefined) return null
  return cur - prev
}

export async function OverviewTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  const month = currentMonth()
  const [disp, checklist, changelog] = await Promise.all([
    displaySnapshot(client.slug),
    readChecklist(client.slug, month),
    readChangelog(client.slug),
  ])

  if (!disp.month || !disp.current.ok) {
    return (
      <div className="space-y-4">
        <EmptyBlockCard
          title="No snapshot cached yet"
          explainer="The W1 snapshot task writes data/<month>/snapshot.json once per month; every tab reads that cache."
          actionId="w1-snapshot"
          actionKind="run"
          actionLabel="Run W1 snapshot"
          ctx={ctx}
          clientSlug={client.slug}
        />
        {checklist.ok && <ChecklistCard checklist={checklist.data} month={month} />}
      </div>
    )
  }

  const snap = disp.current.data
  const prev = disp.prev.ok ? disp.prev.data : null
  const [deltaDoc] = await Promise.all([readDoc(client.slug, `delta-summary-${disp.month}`)])
  const aiTotal =
    snap.ai != null
      ? (snap.ai.mentions_google_aio ?? 0) + (snap.ai.mentions_chatgpt ?? 0)
      : null
  const prevAiTotal =
    prev?.ai != null
      ? (prev.ai.mentions_google_aio ?? 0) + (prev.ai.mentions_chatgpt ?? 0)
      : null

  return (
    <div className="space-y-4">
      {!disp.isCurrent && (
        <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-[12px] text-foreground">
          Showing {fmtMonth(disp.month)} — no {fmtMonth(month)} snapshot yet.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Top 3 rankings"
          value={fmtNumber(snap.rankings?.top3)}
          delta={delta(snap.rankings?.top3, prev?.rankings?.top3)}
          asOf={snap.meta.pulled_at}
        />
        <StatTile
          label="Top 10 rankings"
          value={fmtNumber(snap.rankings?.top10)}
          delta={delta(snap.rankings?.top10, prev?.rankings?.top10)}
          asOf={snap.meta.pulled_at}
        />
        <StatTile
          label="GBP rating"
          value={snap.gbp?.rating != null ? snap.gbp.rating.toFixed(1) : '—'}
          suffix={snap.gbp?.review_count != null ? `${fmtNumber(snap.gbp.review_count)} reviews` : undefined}
          delta={snap.gbp?.new_reviews ?? null}
          asOf={snap.meta.pulled_at}
        />
        {snap.ai !== undefined ? (
          <StatTile
            label="AI mentions"
            value={fmtNumber(aiTotal)}
            delta={delta(aiTotal, prevAiTotal)}
            asOf={snap.meta.pulled_at}
          />
        ) : (
          <StatTile
            label="Tracked keywords"
            value={fmtNumber(snap.rankings?.total)}
            delta={delta(snap.rankings?.total, prev?.rankings?.total)}
            asOf={snap.meta.pulled_at}
          />
        )}
      </div>

      {deltaDoc.ok && (
        <Card>
          <CardTitle aside={<AsOf date={snap.meta.pulled_at} />}>
            Delta summary — {fmtMonth(disp.month)}
          </CardTitle>
          <div className="px-4 py-3">
            <Markdown>{deltaDoc.data.markdown}</Markdown>
          </div>
        </Card>
      )}

      {checklist.ok && <ChecklistCard checklist={checklist.data} month={month} />}

      {changelog.ok && changelog.data.length > 0 && (
        <Card>
          <CardTitle>Recently shipped</CardTitle>
          <div className="divide-y divide-border/60">
            {changelog.data.slice(0, 2).map((entry) => (
              <div key={entry.date} className="px-4 py-2.5">
                <p className="font-mono text-[11px] text-muted-foreground">{fmtDate(entry.date)}</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12.5px]">
                  {entry.lines.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
