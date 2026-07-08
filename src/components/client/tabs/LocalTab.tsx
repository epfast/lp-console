import { Markdown } from '@/components/markdown/Markdown'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import { StatTile } from '@/components/ui/StatTile'
import type { ActionContext } from '@/lib/actions/registry'
import { fmtMonth, fmtNumber } from '@/lib/format'
import { displaySnapshot } from '@/lib/fs/display'
import { latestDataDocMonth, readDoc } from '@/lib/fs/docs'
import type { ClientEntry } from '@/lib/types'
import { AlertTriangle } from 'lucide-react'

export async function LocalTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  const disp = await displaySnapshot(client.slug)

  if (!disp.month || !disp.current.ok) {
    return (
      <EmptyBlockCard
        title="No snapshot cached yet"
        explainer="The GBP block (rating, reviews, NAP) comes from the monthly W1 snapshot's business-listings pull."
        actionId="w1-snapshot"
        actionKind="run"
        actionLabel="Run W1 snapshot"
        ctx={ctx}
        clientSlug={client.slug}
      />
    )
  }

  const snap = disp.current.data
  const gbp = snap.gbp
  const draftsMonth = await latestDataDocMonth(client.slug, 'review-drafts.md')
  const drafts = draftsMonth ? await readDoc(client.slug, `review-drafts-${draftsMonth}`) : null

  return (
    <div className="space-y-4">
      {!disp.isCurrent && (
        <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-[12px]">
          Showing {fmtMonth(disp.month)} — no current-month snapshot yet.
        </p>
      )}

      {gbp?.nap_ok === false && (
        <div className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
          <div className="text-[12.5px]">
            <p className="font-semibold">NAP mismatch on the GBP listing</p>
            <p className="mt-0.5 text-muted-foreground">
              Name/address/phone disagree between the listing and the site — see the delta summary. Fix before the next snapshot.
            </p>
          </div>
        </div>
      )}

      {gbp === null ? (
        <EmptyBlockCard
          title="GBP block unavailable this month"
          explainer="The business-listings pull did not land in this snapshot; the delta summary says why."
          ctx={ctx}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile
            label="Rating"
            value={gbp.rating != null ? gbp.rating.toFixed(1) : '—'}
            asOf={snap.meta.pulled_at}
          />
          <StatTile
            label="Reviews"
            value={fmtNumber(gbp.review_count)}
            delta={gbp.new_reviews}
            asOf={snap.meta.pulled_at}
          />
          <StatTile
            label="NAP"
            value={gbp.nap_ok === null ? '—' : gbp.nap_ok ? 'consistent' : 'mismatch'}
            asOf={snap.meta.pulled_at}
          />
        </div>
      )}

      {drafts?.ok ? (
        <Card>
          <CardTitle>Review response drafts — {fmtMonth(draftsMonth!)}</CardTitle>
          <div className="px-4 py-3">
            <Markdown>{drafts.data.markdown}</Markdown>
          </div>
        </Card>
      ) : (
        (gbp?.new_reviews ?? 0) > 0 && (
          <EmptyBlockCard
            title="No response drafts yet"
            explainer="review-response-writer drafts replies in the client voice into data/<month>/review-drafts.md; you approve and post them."
            actionId="review-drafts"
            actionKind="run"
            actionLabel="Draft responses"
            ctx={ctx}
            clientSlug={client.slug}
          />
        )
      )}
    </div>
  )
}
