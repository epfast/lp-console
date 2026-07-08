import { currentMonth } from '@/lib/env'
import { readSnapshotPair } from '@/lib/fs/snapshot'
import { absent, type Result, type SnapshotV1 } from '@/lib/types'
import { latestSnapshotMonth } from './snapshot'

export interface DisplaySnapshot {
  /** Month actually shown: current if cached, else the latest available. */
  month: string | null
  isCurrent: boolean
  current: Result<SnapshotV1>
  prev: Result<SnapshotV1>
}

/** Tabs render the current month when its snapshot exists, otherwise fall back
 *  to the newest cached month (clearly labeled — the feed already says a pull
 *  is due). */
export async function displaySnapshot(slug: string): Promise<DisplaySnapshot> {
  const cm = currentMonth()
  const pair = await readSnapshotPair(slug, cm)
  if (pair.current.ok) {
    return { month: cm, isCurrent: true, current: pair.current, prev: pair.prev }
  }
  const latest = await latestSnapshotMonth(slug)
  if (!latest) {
    return { month: null, isCurrent: false, current: absent(), prev: absent() }
  }
  const fallback = await readSnapshotPair(slug, latest)
  return { month: latest, isCurrent: false, current: fallback.current, prev: fallback.prev }
}
