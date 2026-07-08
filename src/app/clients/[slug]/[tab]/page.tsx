import { AiVisibilityTab } from '@/components/client/tabs/AiVisibilityTab'
import { LocalTab } from '@/components/client/tabs/LocalTab'
import { OverviewTab } from '@/components/client/tabs/OverviewTab'
import { PerformanceTab } from '@/components/client/tabs/PerformanceTab'
import { SearchConsoleTab } from '@/components/client/tabs/SearchConsoleTab'
import { SeoTab } from '@/components/client/tabs/SeoTab'
import { TrafficTab } from '@/components/client/tabs/TrafficTab'
import { currentMonth, getClientsRoot } from '@/lib/env'
import { getClient } from '@/lib/fs/registry'
import type { ClientEntry } from '@/lib/types'
import type { ActionContext } from '@/lib/actions/registry'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

const TAB_COMPONENTS: Record<
  string,
  (props: { client: ClientEntry; ctx: ActionContext }) => Promise<React.ReactElement>
> = {
  overview: OverviewTab,
  seo: SeoTab,
  local: LocalTab,
  traffic: TrafficTab,
  'search-console': SearchConsoleTab,
  performance: PerformanceTab,
  'ai-visibility': AiVisibilityTab,
}

export default async function TabPage({
  params,
}: {
  params: Promise<{ slug: string; tab: string }>
}) {
  const { slug, tab } = await params
  const Tab = TAB_COMPONENTS[tab]
  if (!Tab) notFound()
  const client = await getClient(slug)
  if (!client) notFound()
  const ctx: ActionContext = { client, month: currentMonth(), clientsRoot: getClientsRoot() }
  return <Tab client={client} ctx={ctx} />
}
