import { describe, expect, it } from 'vitest'
import { normalizeSnapshot } from './snapshot'

const FULL = {
  schema_version: 1,
  meta: { client: 'cedar-and-stone-builders', month: '2026-07', pulled_at: '2026-07-02', tier: 'authority' },
  rankings: {
    total: 412, top3: 18, top10: 74,
    movers_up: [{ term: 'custom home builder san jose', from: 12, to: 6, url: '/services' }],
    movers_down: [],
  },
  tracked_terms: [
    {
      term: 'custom home builder san jose', position: 4,
      local_pack: { present: true, position: 2 },
      aio: { present: true, client_cited: false, cited_domains: ['rival.com'] },
      top3_domains: ['rival.com', 'other.com', 'third.com'],
    },
  ],
  gbp: { rating: 4.8, review_count: 132, new_reviews: 2, nap_ok: true },
  ga4: null,
  gsc: null,
  ai: { mentions_google_aio: 4, mentions_chatgpt: 3, new_mentions: [] },
  competitors: { entered_top3: [{ domain: 'rival.com', term: 'x' }], left_top3: [], gbp: [] },
}

describe('normalizeSnapshot', () => {
  it('passes a full v1 snapshot through', () => {
    const s = normalizeSnapshot(FULL)
    expect(s).not.toBeNull()
    expect(s!.meta.tier).toBe('authority')
    expect(s!.rankings!.movers_up).toHaveLength(1)
    expect(s!.tracked_terms![0].local_pack!.position).toBe(2)
    expect(s!.gbp!.new_reviews).toBe(2)
    expect(s!.ga4).toBeNull()
    expect(s!.gsc).toBeNull()
    expect(s!.ai!.mentions_google_aio).toBe(4)
    expect(s!.competitors!.entered_top3).toHaveLength(1)
  })

  it('distinguishes absent ai key (not applicable) from null', () => {
    const noAi = normalizeSnapshot({ meta: FULL.meta })
    expect(noAi!.ai).toBeUndefined()
    const nullAi = normalizeSnapshot({ meta: FULL.meta, ai: null })
    expect(nullAi!.ai).toBeNull()
  })

  it('null and missing blocks degrade to null', () => {
    const s = normalizeSnapshot({ meta: FULL.meta, rankings: null })
    expect(s!.rankings).toBeNull()
    expect(s!.gbp).toBeNull()
    expect(s!.tracked_terms).toBeNull()
    expect(s!.competitors).toBeNull()
  })

  it('filters malformed movers and coerces bad numbers to null', () => {
    const s = normalizeSnapshot({
      meta: FULL.meta,
      rankings: {
        total: 'not-a-number',
        movers_up: [{ term: 'ok', from: 9, to: 4 }, { from: 1, to: 2 }, 'junk'],
        movers_down: 'junk',
      },
    })
    expect(s!.rankings!.total).toBeNull()
    expect(s!.rankings!.movers_up).toHaveLength(1)
    expect(s!.rankings!.movers_down).toEqual([])
  })

  it('unrecognized tier falls back to foundation; non-object input is null', () => {
    expect(normalizeSnapshot({ meta: { tier: 'platinum' } })!.meta.tier).toBe('foundation')
    expect(normalizeSnapshot('nope')).toBeNull()
    expect(normalizeSnapshot(null)).toBeNull()
    expect(normalizeSnapshot([1, 2])).toBeNull()
  })
})
