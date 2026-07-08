import { PortfolioTable, type PortfolioRow } from '@/components/home/PortfolioTable'
import { StudioCards } from '@/components/home/StudioCards'
import { Card } from '@/components/ui/Card'
import { currentMonth, getClientsRoot } from '@/lib/env'
import { loadClientFeed, loadStudioFeed } from '@/lib/feed/load'
import { alertCount } from '@/lib/feed/rules'
import { readChecklist, weekProgress } from '@/lib/fs/checklist'
import { readRegistry } from '@/lib/fs/registry'
import { latestSnapshotMonth, readSnapshot } from '@/lib/fs/snapshot'
import type { ClientEntry } from '@/lib/types'

export const dynamic = 'force-dynamic'

async function buildRow(client: ClientEntry, month: string): Promise<PortfolioRow> {
  const [cards, checklist, latestMonth] = await Promise.all([
    loadClientFeed(client),
    readChecklist(client.slug, month),
    latestSnapshotMonth(client.slug),
  ])
  const latest = latestMonth ? await readSnapshot(client.slug, latestMonth) : null
  return {
    client,
    cards,
    progress: checklist.ok ? weekProgress(checklist.data) : null,
    snapshotAsOf: latest?.ok ? latest.data.meta.pulled_at || null : null,
  }
}

export default async function Home() {
  const registry = await readRegistry()
  const month = currentMonth()
  const root = getClientsRoot()

  if (!registry.ok) {
    return (
      <Card className="mx-auto max-w-xl p-6">
        <h2 className="font-display text-lg">
          {registry.reason === 'absent' ? 'No clients root yet' : 'clients.json is unreadable'}
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          {registry.reason === 'absent' ? (
            <>
              Nothing found at <code className="font-mono text-[12px]">{root}</code>. Run{' '}
              <code className="font-mono text-[12px]">npm run scaffold</code> to create it, then
              add the first client via the client-onboarding skill.
            </>
          ) : (
            registry.message
          )}
        </p>
      </Card>
    )
  }

  const active = registry.data.filter((c) => c.active)
  const [rows, studio] = await Promise.all([
    Promise.all(active.map((c) => buildRow(c, month))),
    loadStudioFeed(),
  ])
  rows.sort(
    (a, b) =>
      alertCount(b.cards) - alertCount(a.cards) ||
      a.client.name.localeCompare(b.client.name),
  )

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Portfolio
          </h2>
          <span className="text-[12px] text-muted-foreground">
            {active.length} active client{active.length === 1 ? '' : 's'}
          </span>
        </div>
        {active.length === 0 ? (
          <Card className="p-6 text-[13px] text-muted-foreground">
            No active clients in clients.json yet. Onboard the first one with the
            client-onboarding skill.
          </Card>
        ) : (
          <PortfolioTable rows={rows} />
        )}
      </section>
      <StudioCards cards={studio} ctx={{ month, clientsRoot: root }} />
    </div>
  )
}
