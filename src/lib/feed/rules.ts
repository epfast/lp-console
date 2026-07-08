import { findItem } from '@/lib/fs/checklist'
import { fmtMonth, repoHttpUrl } from '@/lib/format'
import type {
  Checklist, ClientEntry, FeedCard, ProspectEntry, Result, Roadmap,
  Severity, SnapshotV1, TrendRow,
} from '@/lib/types'

export interface ClientFeedInput {
  client: ClientEntry
  /** Current month, YYYY-MM (derived from `today` by the loader). */
  month: string
  snapshotCurrent: Result<SnapshotV1>
  checklist: Result<Checklist>
  trend: Result<TrendRow[]>
  roadmap: Result<Roadmap>
  today: Date
}

const SEVERITY_RANK: Record<Severity, number> = { action: 0, warn: 1, info: 2 }

function sortCards(cards: FeedCard[]): FeedCard[] {
  // Stable: severity first, original rule order within severity
  return cards
    .map((card, i) => ({ card, i }))
    .sort((a, b) => SEVERITY_RANK[a.card.severity] - SEVERITY_RANK[b.card.severity] || a.i - b.i)
    .map((x) => x.card)
}

/** Cards a client needs today. Pure function of filesystem state + clock —
 *  nothing is stored; the feed is recomputed on every load. */
export function computeClientFeed(i: ClientFeedInput): FeedCard[] {
  const cards: FeedCard[] = []
  const { client, month, today } = i
  const slug = client.slug
  const day = today.getDate()

  const snap = i.snapshotCurrent.ok ? i.snapshotCurrent.data : null
  const checklist: Checklist | null = i.checklist.ok ? i.checklist.data : null
  const checklistMissing = !i.checklist.ok && i.checklist.reason === 'absent'
  const unchecked = (key: string) => {
    if (!checklist) return false
    const item = findItem(checklist, key)
    return item !== null && !item.done
  }

  // 1 — W1 snapshot due
  if (!i.snapshotCurrent.ok && i.snapshotCurrent.reason === 'absent' && day >= 2) {
    cards.push({
      id: `${slug}:snapshot-due`,
      clientSlug: slug,
      severity: 'action',
      title: 'W1 snapshot due',
      detail: `No ${fmtMonth(month)} snapshot yet. One cached pull per month feeds everything downstream.`,
      action: { kind: 'run', actionId: 'w1-snapshot', label: 'Run W1 snapshot' },
    })
  }

  // Month not started: checklist file missing suppresses the checklist rules (2/3/6/7)
  if (checklistMissing) {
    cards.push({
      id: `${slug}:month-not-started`,
      clientSlug: slug,
      severity: 'action',
      title: 'Month not started',
      detail: `No checklist-${month}.md yet. Create it from the client-website-month template to start the cycle.`,
      action: { kind: 'copy', actionId: 'month-kickoff', label: 'Copy kickoff prompt' },
    })
  }

  // 2 — maintenance not merged
  if (unchecked('maintenance')) {
    const pulls = repoHttpUrl(client.repo)
    cards.push({
      id: `${slug}:maintenance`,
      clientSlug: slug,
      severity: 'action',
      title: 'Maintenance not merged',
      detail: 'The W1 dependency/security pass has not shipped. Everything else waits on this gate.',
      action: pulls
        ? { kind: 'link', href: `${pulls}/pulls`, label: 'Open PRs' }
        : { kind: 'copy', actionId: 'maintenance-routine', label: 'Copy maintenance prompt' },
      secondary: pulls
        ? { kind: 'copy', actionId: 'maintenance-routine', label: 'Copy maintenance prompt' }
        : undefined,
    })
  }

  // 3 — plan the month
  if (snap && unchecked('briefs')) {
    cards.push({
      id: `${slug}:plan-month`,
      clientSlug: slug,
      severity: 'action',
      title: 'Plan the month',
      detail: 'Snapshot is cached; the W2 topical-map delta turns it into approved briefs.',
      action: { kind: 'run', actionId: 'aeo-delta', label: 'Run topical-map delta' },
    })
  }

  // 4 — reviews awaiting response
  const newReviews = snap?.gbp?.new_reviews ?? null
  if (newReviews !== null && newReviews > 0) {
    cards.push({
      id: `${slug}:reviews`,
      clientSlug: slug,
      severity: 'action',
      title: `${newReviews} review${newReviews === 1 ? '' : 's'} awaiting response`,
      detail: 'Draft replies in the client voice; you approve and post them.',
      action: { kind: 'run', actionId: 'review-drafts', label: 'Draft responses' },
    })
  }

  // 5 — pages slipping
  const down = snap?.rankings?.movers_down ?? []
  if (down.length >= 3) {
    cards.push({
      id: `${slug}:movers-down`,
      clientSlug: slug,
      severity: 'warn',
      title: `Pages slipping: ${down.length} terms down`,
      detail: down.slice(0, 3).map((m) => m.term).join(' · '),
      action: { kind: 'link', href: `/clients/${slug}/seo`, label: 'Open SEO tab' },
    })
  }

  // 6 — report due
  if (day >= 22 && unchecked('report')) {
    cards.push({
      id: `${slug}:report-due`,
      clientSlug: slug,
      severity: 'action',
      title: 'Report due',
      detail: 'W4: the monthly report writes from the cached snapshot and the shipped work.',
      action: { kind: 'run', actionId: 'monthly-report', label: 'Draft report' },
    })
  }

  // 7 — quarterly overlay due (month position within the quarter matches the marker)
  const monthNum = Number(month.slice(5, 7))
  const quarterPos = ((monthNum - 1) % 3) + 1
  if (
    client.quarter_marker_month !== null &&
    quarterPos === client.quarter_marker_month &&
    unchecked('quarterly')
  ) {
    cards.push({
      id: `${slug}:quarterly`,
      clientSlug: slug,
      severity: 'action',
      title: 'Quarterly overlay due',
      detail: 'Performance · WCAG · AI visibility · schema sweep · prune. Run after Pass 1.',
      action: { kind: 'copy', actionId: 'quarterly-pack', label: 'Copy audit prompts' },
    })
  }

  // 8 — headline win: this month's trend row rose vs the prior row (authority only)
  if (client.tier === 'authority' && i.trend.ok) {
    const rows = i.trend.data
    const idx = rows.findIndex((r) => r.month === month)
    const cur = idx >= 0 ? rows[idx] : undefined
    const prior = idx > 0 ? rows[idx - 1] : undefined
    if (
      cur && prior &&
      cur.mentions_google_aio + cur.mentions_chatgpt >
        prior.mentions_google_aio + prior.mentions_chatgpt
    ) {
      const mention = snap?.ai?.new_mentions?.[0]
      cards.push({
        id: `${slug}:headline-win`,
        clientSlug: slug,
        severity: 'info',
        title: 'Headline win: AI mentions up',
        detail: mention
          ? `New ${mention.platform} mention on "${mention.query}" — feed it to the report.`
          : `AI mentions rose to ${cur.mentions_google_aio + cur.mentions_chatgpt} this month — feed it to the report.`,
        action: { kind: 'link', href: `/clients/${slug}/ai-visibility`, label: 'Open evidence' },
      })
    }
  }

  // 9 — backlog open
  if (i.roadmap.ok && i.roadmap.data.openCount > 0) {
    cards.push({
      id: `${slug}:backlog`,
      clientSlug: slug,
      severity: 'info',
      title: `Backlog: ${i.roadmap.data.openCount} open`,
      detail: 'Roadmap items waiting for a W2/W3 slot.',
      action: { kind: 'link', href: `/clients/${slug}/doc/roadmap`, label: 'Open roadmap' },
    })
  }

  return sortCards(cards)
}

export interface StudioFeedInput {
  queue: Result<ProspectEntry[]>
}

/** Own-studio cards from the prospects folder. */
export function computeStudioFeed(i: StudioFeedInput): FeedCard[] {
  const cards: FeedCard[] = []
  if (i.queue.ok) {
    const queued = i.queue.data.filter((e) => e.status === 'queued').length
    if (queued < 5) {
      cards.push({
        id: 'studio:queue-low',
        severity: 'action',
        title: `Teardown queue low: ${queued} queued`,
        detail: 'The weekly loop briefs up to 3 per Monday; below 5 the outreach engine starves.',
        action: { kind: 'run', actionId: 'prospect-teardowns', label: 'Run teardowns' },
      })
    }
    const briefed = i.queue.data.filter((e) => e.status === 'briefed')
    if (briefed.length > 0) {
      cards.push({
        id: 'studio:briefs',
        severity: 'info',
        title: `${briefed.length} teardown brief${briefed.length === 1 ? '' : 's'} awaiting review`,
        detail: `${briefed.map((e) => e.domain).join(' · ')} — briefs in _prospects/inbox/`,
      })
    }
  }
  return sortCards(cards)
}

/** Home-row alert count: action + warn cards only. */
export function alertCount(cards: FeedCard[]): number {
  return cards.filter((c) => c.severity !== 'info').length
}
