import { currentMonth, getToday } from '@/lib/env'
import { readChecklist } from '@/lib/fs/checklist'
import { readQueue } from '@/lib/fs/prospects'
import { readRoadmap } from '@/lib/fs/roadmap'
import { readSnapshot } from '@/lib/fs/snapshot'
import { readTrend } from '@/lib/fs/trend'
import type { ClientEntry, FeedCard } from '@/lib/types'
import { computeClientFeed, computeStudioFeed } from './rules'

export async function loadClientFeed(client: ClientEntry): Promise<FeedCard[]> {
  const today = getToday()
  const month = currentMonth()
  const [snapshotCurrent, checklist, trend, roadmap] = await Promise.all([
    readSnapshot(client.slug, month),
    readChecklist(client.slug, month),
    readTrend(client.slug),
    readRoadmap(client.slug),
  ])
  return computeClientFeed({
    client,
    month,
    snapshotCurrent,
    checklist,
    trend,
    roadmap,
    today,
  })
}

export async function loadStudioFeed(): Promise<FeedCard[]> {
  return computeStudioFeed({ queue: await readQueue() })
}
