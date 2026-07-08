import { EmptyBlockCard } from '@/components/ui/EmptyBlockCard'
import { StatTile } from '@/components/ui/StatTile'
import type { ActionContext } from '@/lib/actions/registry'
import { fmtNumber } from '@/lib/format'
import { displaySnapshot } from '@/lib/fs/display'
import type { ClientEntry } from '@/lib/types'

export async function TrafficTab({ client, ctx }: { client: ClientEntry; ctx: ActionContext }) {
  const disp = await displaySnapshot(client.slug)
  const ga4 = disp.current.ok ? disp.current.data.ga4 : null

  if (!ga4) {
    return (
      <EmptyBlockCard
        title="Traffic (GA4)"
        explainer="Produced by the analytics CLI — not set up yet. The snapshot writes ga4: null until the CLI exists; its shape is already pinned in the data contract, so this tab lights up the month the CLI ships."
        ctx={ctx}
      />
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatTile
        label="Sessions"
        value={fmtNumber(ga4.sessions)}
        delta={ga4.mom_pct.sessions ?? null}
        suffix={ga4.mom_pct.sessions != null ? '% MoM' : undefined}
        asOf={disp.current.ok ? disp.current.data.meta.pulled_at : null}
      />
      <StatTile label="Organic sessions" value={fmtNumber(ga4.organic_sessions)} />
      <StatTile label="Conversions" value={fmtNumber(ga4.conversions)} />
    </div>
  )
}
