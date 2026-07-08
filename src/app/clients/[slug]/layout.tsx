import { CompetitorPanel } from '@/components/client/CompetitorPanel'
import { DocumentsCard } from '@/components/client/DocumentsCard'
import { FeedRail } from '@/components/client/FeedRail'
import { ProfileCard } from '@/components/client/ProfileCard'
import { TabNav } from '@/components/client/TabNav'
import { AsOf } from '@/components/ui/AsOf'
import { currentMonth, getClientsRoot } from '@/lib/env'
import { loadClientFeed } from '@/lib/feed/load'
import { readChangelog } from '@/lib/fs/changelog'
import { displaySnapshot } from '@/lib/fs/display'
import { latestDataDocMonth } from '@/lib/fs/docs'
import { readRoadmap } from '@/lib/fs/roadmap'
import { listReports } from '@/lib/fs/reports'
import { getClient } from '@/lib/fs/registry'
import { readTrend } from '@/lib/fs/trend'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function ClientLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const client = await getClient(slug)
  if (!client) notFound()

  const ctx = { client, month: currentMonth(), clientsRoot: getClientsRoot() }
  const [cards, disp, trend, reports, roadmap, changelog, deltaMonth] = await Promise.all([
    loadClientFeed(client),
    displaySnapshot(slug),
    readTrend(slug),
    listReports(slug),
    readRoadmap(slug),
    readChangelog(slug),
    latestDataDocMonth(slug, 'delta-summary.md'),
  ])

  return (
    <div className="grid gap-6 xl:grid-cols-[270px_minmax(0,1fr)_300px]">
      <div className="order-2 space-y-4 xl:order-1">
        <ProfileCard client={client} />
        <DocumentsCard
          slug={slug}
          reports={reports}
          latestDeltaMonth={deltaMonth}
          roadmap={roadmap}
          hasChangelog={changelog.ok}
        />
        <CompetitorPanel snapshot={disp.current} trend={trend} />
      </div>

      <div className="order-1 min-w-0 xl:order-2">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-xl tracking-tight">{client.name}</h1>
          {disp.current.ok && <AsOf date={disp.current.data.meta.pulled_at} prefix="snapshot" />}
        </div>
        <TabNav slug={slug} />
        <div className="pt-5">{children}</div>
      </div>

      <div className="order-3">
        <FeedRail cards={cards} ctx={ctx} />
      </div>
    </div>
  )
}
