import { describe, expect, it } from 'vitest'
import { parseTrend } from './trend'

const HEADER =
  'month,mentions_google_aio,mentions_chatgpt,queries_with_brand_present,queries_total,top_cited_competitor_domain,notes'

describe('parseTrend', () => {
  it('parses rows, coerces numerics, sorts by month', () => {
    const res = parseTrend(
      `${HEADER}\n2026-06,2,2,5,12,rival.com,steady\n2026-05,1,1,4,12,rival.com,first pull\n`,
    )
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.data.map((r) => r.month)).toEqual(['2026-05', '2026-06'])
    expect(res.data[1].mentions_google_aio).toBe(2)
    expect(res.data[1].queries_total).toBe(12)
    expect(res.asOf).toBe('2026-06')
  })

  it('handles RFC4180-quoted commas in notes', () => {
    const res = parseTrend(
      `${HEADER}\n2026-07,4,3,7,12,rival.com,"new mention, via AIO citation"\n`,
    )
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.data[0].notes).toBe('new mention, via AIO citation')
  })

  it('rejects a header missing contract columns', () => {
    const res = parseTrend('month,mentions_google_aio\n2026-07,4\n')
    expect(res.ok).toBe(false)
    if (res.ok) return
    expect(res.reason).toBe('malformed')
    expect(res.message).toContain('queries_total')
  })

  it('skips rows with malformed months and coerces bad numerics to 0', () => {
    const res = parseTrend(
      `${HEADER}\nnot-a-month,1,1,1,1,x.com,skip me\n2026-07,oops,3,7,12,rival.com,ok\n`,
    )
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.data).toHaveLength(1)
    expect(res.data[0].mentions_google_aio).toBe(0)
    expect(res.data[0].mentions_chatgpt).toBe(3)
  })
})
