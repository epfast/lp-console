// The fixture acceptance test: the committed clients-root on the frozen clock
// (2026-07-08) must light up exactly the cards the plan enumerates.
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { alertCount } from './rules'

beforeAll(() => {
  process.env.LP_CLIENTS_ROOT = path.resolve(__dirname, '../../../fixtures/clients-root')
  process.env.LP_TODAY = '2026-07-08'
})

async function feedFor(slug: string) {
  const { readRegistryFrom } = await import('@/lib/fs/registry')
  const { loadClientFeed } = await import('./load')
  const reg = await readRegistryFrom(process.env.LP_CLIENTS_ROOT!)
  if (!reg.ok) throw new Error('fixture registry unreadable')
  const client = reg.data.find((c) => c.slug === slug)
  if (!client) throw new Error(`fixture client missing: ${slug}`)
  return loadClientFeed(client)
}

describe('fixture feed enumeration on 2026-07-08', () => {
  it('cedar-and-stone-builders: plan-month + reviews (action), headline-win + backlog (info)', async () => {
    const cards = await feedFor('cedar-and-stone-builders')
    expect(cards.map((c) => c.id)).toEqual([
      'cedar-and-stone-builders:plan-month',
      'cedar-and-stone-builders:reviews',
      'cedar-and-stone-builders:headline-win',
      'cedar-and-stone-builders:backlog',
    ])
    expect(alertCount(cards)).toBe(2)
    expect(cards.find((c) => c.id.endsWith(':backlog'))?.title).toBe('Backlog: 4 open')
    expect(cards.find((c) => c.id.endsWith(':reviews'))?.title).toBe('2 reviews awaiting response')
  })

  it('harbor-dental: maintenance + plan-month + quarterly (action), movers-down (warn), backlog (info)', async () => {
    const cards = await feedFor('harbor-dental')
    expect(cards.map((c) => c.id)).toEqual([
      'harbor-dental:maintenance',
      'harbor-dental:plan-month',
      'harbor-dental:quarterly',
      'harbor-dental:movers-down',
      'harbor-dental:backlog',
    ])
    expect(alertCount(cards)).toBe(4)
    expect(cards.find((c) => c.id.endsWith(':movers-down'))?.title).toBe('Pages slipping: 4 terms down')
  })

  it('bloom-wellness: snapshot-due + month-not-started, nothing else', async () => {
    const cards = await feedFor('bloom-wellness')
    expect(cards.map((c) => c.id)).toEqual([
      'bloom-wellness:snapshot-due',
      'bloom-wellness:month-not-started',
    ])
    expect(alertCount(cards)).toBe(2)
  })

  it('studio: queue low (3 queued) + 2 briefs awaiting review', async () => {
    const { loadStudioFeed } = await import('./load')
    const cards = await loadStudioFeed()
    expect(cards.map((c) => c.id)).toEqual(['studio:queue-low', 'studio:briefs'])
    expect(cards[0].title).toBe('Teardown queue low: 3 queued')
    expect(cards[1].title).toBe('2 teardown briefs awaiting review')
  })
})
