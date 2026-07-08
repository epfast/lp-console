import { parseChecklist } from '@/lib/fs/checklist'
import {
  absent, malformed,
  type ClientEntry, type Result, type SnapshotV1, type TrendRow,
} from '@/lib/types'
import { describe, expect, it } from 'vitest'
import { alertCount, computeClientFeed, computeStudioFeed, type ClientFeedInput } from './rules'

const CLIENT: ClientEntry = {
  name: 'Test Client',
  active: true,
  tier: 'growth',
  industry: 'lifestyle',
  domain: 'test.com',
  repo: 'git@github.com:lumierepixel/test.git',
  folder: '~/lp-clients/test-client',
  location_name: null,
  brand: null,
  gbp_name: null,
  tracked_terms: [],
  quarter_marker_month: 1,
  slug: 'test-client',
}

const CHECKLIST_ALL_UNCHECKED = parseChecklist(`# Checklist - Test - 2026-07

## W1 - Maintain and Measure
- [ ] maintenance: run and merged
- [ ] snapshot: pulled and cached
- [ ] regression: scan and form test
- [ ] reviews: answered

## W2 - Plan and Build
- [ ] briefs: approved

## W4 - Report and Communicate
- [ ] report: delivered

## Q - Quarterly overlay
- [ ] quarterly: audits
`)

function snapshot(overrides: Partial<SnapshotV1> = {}): Result<SnapshotV1> {
  return {
    ok: true,
    data: {
      schema_version: 1,
      meta: { client: 'test-client', month: '2026-07', pulled_at: '2026-07-02', tier: 'growth' },
      rankings: { total: 100, top3: 5, top10: 20, movers_up: [], movers_down: [] },
      tracked_terms: [],
      gbp: { rating: 4.8, review_count: 100, new_reviews: 0, nap_ok: true },
      ga4: null,
      gsc: null,
      competitors: { entered_top3: [], left_top3: [], gbp: [] },
      ...overrides,
    },
  }
}

function input(overrides: Partial<ClientFeedInput> = {}): ClientFeedInput {
  return {
    client: CLIENT,
    month: '2026-07',
    snapshotCurrent: snapshot(),
    checklist: { ok: true, data: CHECKLIST_ALL_UNCHECKED },
    trend: absent(),
    roadmap: absent(),
    today: new Date('2026-07-08T12:00:00'),
    ...overrides,
  }
}

const ids = (cards: ReturnType<typeof computeClientFeed>) =>
  cards.map((c) => c.id.split(':')[1])

describe('rule 1 - snapshot due', () => {
  it('fires when the snapshot is absent and day >= 2', () => {
    const cards = computeClientFeed(input({ snapshotCurrent: absent(), today: new Date('2026-07-02T12:00:00') }))
    expect(ids(cards)).toContain('snapshot-due')
  })
  it('does not fire on day 1', () => {
    const cards = computeClientFeed(input({ snapshotCurrent: absent(), today: new Date('2026-07-01T12:00:00') }))
    expect(ids(cards)).not.toContain('snapshot-due')
  })
  it('does not fire for a malformed (present) snapshot', () => {
    const cards = computeClientFeed(input({ snapshotCurrent: malformed('bad json') }))
    expect(ids(cards)).not.toContain('snapshot-due')
  })
})

describe('rules 2/3/6/7 - checklist driven', () => {
  it('fires maintenance + plan-month when unchecked, with PR link + copy fallback', () => {
    const cards = computeClientFeed(input())
    expect(ids(cards)).toContain('maintenance')
    expect(ids(cards)).toContain('plan-month')
    const maint = cards.find((c) => c.id.endsWith(':maintenance'))!
    expect(maint.action?.href).toBe('https://github.com/lumierepixel/test/pulls')
    expect(maint.secondary?.kind).toBe('copy')
  })
  it('plan-month needs a cached snapshot', () => {
    const cards = computeClientFeed(input({ snapshotCurrent: absent() }))
    expect(ids(cards)).not.toContain('plan-month')
  })
  it('report fires on day 22, not day 21', () => {
    expect(ids(computeClientFeed(input({ today: new Date('2026-07-21T12:00:00') })))).not.toContain('report-due')
    expect(ids(computeClientFeed(input({ today: new Date('2026-07-22T12:00:00') })))).toContain('report-due')
  })
  it('quarterly fires only when the month position matches the marker', () => {
    // July position = ((7-1)%3)+1 = 1
    expect(ids(computeClientFeed(input()))).toContain('quarterly')
    const marker2 = { ...CLIENT, quarter_marker_month: 2 }
    expect(ids(computeClientFeed(input({ client: marker2 })))).not.toContain('quarterly')
    const noMarker = { ...CLIENT, quarter_marker_month: null }
    expect(ids(computeClientFeed(input({ client: noMarker })))).not.toContain('quarterly')
  })
  it('checked items silence their rules', () => {
    const done = parseChecklist('## W1 - x\n- [x] maintenance: merged\n## W2 - x\n- [x] briefs: approved\n')
    const cards = computeClientFeed(input({ checklist: { ok: true, data: done } }))
    expect(ids(cards)).not.toContain('maintenance')
    expect(ids(cards)).not.toContain('plan-month')
  })
  it('missing checklist suppresses 2/3/6/7 and emits month-not-started', () => {
    const cards = computeClientFeed(input({
      checklist: absent(),
      today: new Date('2026-07-25T12:00:00'), // day >= 22 would fire report if not suppressed
    }))
    const got = ids(cards)
    expect(got).toContain('month-not-started')
    expect(got).not.toContain('maintenance')
    expect(got).not.toContain('plan-month')
    expect(got).not.toContain('report-due')
    expect(got).not.toContain('quarterly')
  })
})

describe('rule 4 - reviews', () => {
  it('fires for new_reviews > 0, skips 0 and null', () => {
    const withReviews = snapshot({ gbp: { rating: 4.8, review_count: 102, new_reviews: 2, nap_ok: true } })
    expect(ids(computeClientFeed(input({ snapshotCurrent: withReviews })))).toContain('reviews')
    expect(ids(computeClientFeed(input()))).not.toContain('reviews') // 0
    const nullReviews = snapshot({ gbp: { rating: 4.8, review_count: 102, new_reviews: null, nap_ok: true } })
    expect(ids(computeClientFeed(input({ snapshotCurrent: nullReviews })))).not.toContain('reviews')
  })
})

describe('rule 5 - movers down', () => {
  const movers = (n: number) =>
    snapshot({
      rankings: {
        total: 100, top3: 5, top10: 20, movers_up: [],
        movers_down: Array.from({ length: n }, (_, i) => ({ term: `t${i}`, from: 5, to: 9, url: null })),
      },
    })
  it('fires at 3, not at 2, with warn severity', () => {
    expect(ids(computeClientFeed(input({ snapshotCurrent: movers(2) })))).not.toContain('movers-down')
    const cards = computeClientFeed(input({ snapshotCurrent: movers(3) }))
    const card = cards.find((c) => c.id.endsWith(':movers-down'))
    expect(card?.severity).toBe('warn')
  })
})

describe('rule 8 - headline win', () => {
  const trend = (rows: Array<[string, number, number]>): Result<TrendRow[]> => ({
    ok: true,
    data: rows.map(([month, aio, gpt]) => ({
      month, mentions_google_aio: aio, mentions_chatgpt: gpt,
      queries_with_brand_present: 0, queries_total: 12,
      top_cited_competitor_domain: '', notes: '',
    })),
  })
  const authority = { ...CLIENT, tier: 'authority' as const }

  it('fires when the current row rose vs the prior row (authority only)', () => {
    const rising = trend([['2026-06', 2, 2], ['2026-07', 4, 3]])
    expect(ids(computeClientFeed(input({ client: authority, trend: rising })))).toContain('headline-win')
    expect(ids(computeClientFeed(input({ trend: rising })))).not.toContain('headline-win') // growth tier
  })
  it('does not fire flat, falling, without a current row, or without a prior row', () => {
    expect(ids(computeClientFeed(input({ client: authority, trend: trend([['2026-06', 2, 2], ['2026-07', 2, 2]]) })))).not.toContain('headline-win')
    expect(ids(computeClientFeed(input({ client: authority, trend: trend([['2026-06', 4, 3], ['2026-07', 2, 2]]) })))).not.toContain('headline-win')
    expect(ids(computeClientFeed(input({ client: authority, trend: trend([['2026-05', 1, 1], ['2026-06', 4, 3]]) })))).not.toContain('headline-win')
    expect(ids(computeClientFeed(input({ client: authority, trend: trend([['2026-07', 4, 3]]) })))).not.toContain('headline-win')
  })
})

describe('rule 9 - backlog', () => {
  it('fires only when open items exist', () => {
    const open = { ok: true as const, data: { sections: [], openCount: 4 } }
    const cards = computeClientFeed(input({ roadmap: open }))
    const card = cards.find((c) => c.id.endsWith(':backlog'))
    expect(card?.title).toBe('Backlog: 4 open')
    const none = { ok: true as const, data: { sections: [], openCount: 0 } }
    expect(ids(computeClientFeed(input({ roadmap: none })))).not.toContain('backlog')
  })
})

describe('ordering and alert count', () => {
  it('sorts action > warn > info and counts non-info alerts', () => {
    const cards = computeClientFeed(input({
      snapshotCurrent: snapshot({
        rankings: {
          total: 100, top3: 5, top10: 20, movers_up: [],
          movers_down: [
            { term: 'a', from: 1, to: 2, url: null },
            { term: 'b', from: 1, to: 2, url: null },
            { term: 'c', from: 1, to: 2, url: null },
          ],
        },
      }),
      roadmap: { ok: true, data: { sections: [], openCount: 1 } },
    }))
    const severities = cards.map((c) => c.severity)
    expect([...severities].sort((a, b) => severities.indexOf(a) - severities.indexOf(b))).toEqual(severities)
    expect(severities.at(-1)).toBe('info')
    expect(alertCount(cards)).toBe(severities.filter((s) => s !== 'info').length)
  })
})

describe('studio feed', () => {
  it('queue low below 5 queued; briefs card lists domains', () => {
    const queue = {
      ok: true as const,
      data: [
        { domain: 'a.com', company: null, segment: null, source: null, status: 'queued', added: null, briefed: null },
        { domain: 'b.com', company: null, segment: null, source: null, status: 'briefed', added: null, briefed: '2026-07-06' },
        { domain: 'c.com', company: null, segment: null, source: null, status: 'briefed', added: null, briefed: '2026-06-30' },
      ],
    }
    const cards = computeStudioFeed({ queue })
    expect(cards.map((c) => c.id)).toEqual(['studio:queue-low', 'studio:briefs'])
    expect(cards[0].title).toBe('Teardown queue low: 1 queued')
    expect(cards[1].detail).toContain('b.com')
  })
  it('no queue-low card at 5+ queued; nothing when queue.json is absent', () => {
    const five = {
      ok: true as const,
      data: Array.from({ length: 5 }, (_, i) => ({
        domain: `q${i}.com`, company: null, segment: null, source: null,
        status: 'queued', added: null, briefed: null,
      })),
    }
    expect(computeStudioFeed({ queue: five }).map((c) => c.id)).toEqual([])
    expect(computeStudioFeed({ queue: absent() })).toEqual([])
  })
})
