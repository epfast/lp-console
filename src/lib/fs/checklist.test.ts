import { describe, expect, it } from 'vitest'
import { findItem, parseChecklist, weekProgress } from './checklist'

const FULL = `# Checklist - Harbor Dental - 2026-07

## W1 - Maintain and Measure
- [ ] maintenance: nextjs-site-maintenance run and merged
- [x] snapshot: data snapshot pulled and cached (rankings/SERP/GBP [+AI])
- [X] regression: regression scan and form test
- [x] reviews: new reviews answered

## W2 - Plan and Build
- [ ] briefs: aeo-topical-map delta briefs approved
- [ ] pages: pages built on preview (max 5)
- [ ] schema: json-ld on every new page

## W3 - Optimize and Ship
- [ ] refresh: 2-3 slipping pages refreshed
- [ ] images: image-video-seo pass on new assets
- [ ] ship: merged, sitemap resubmitted, indexing requested, live smoke test

## W4 - Report and Communicate
- [ ] report: monthly-client-report delivered
- [ ] summary: client-comms summary sent
- [ ] changelog: changelog.md updated

## Q - Quarterly overlay (check off only when due)
- [ ] quarterly: performance / WCAG / AI visibility / schema sweep / prune
`

describe('parseChecklist', () => {
  it('parses the contract template', () => {
    const cl = parseChecklist(FULL)
    expect(cl.title).toBe('Checklist - Harbor Dental - 2026-07')
    expect(cl.weeks.map((w) => w.id)).toEqual(['W1', 'W2', 'W3', 'W4', 'Q'])
    expect(cl.weeks[0].items).toHaveLength(4)
    expect(findItem(cl, 'maintenance')?.done).toBe(false)
    expect(findItem(cl, 'snapshot')?.done).toBe(true)
    expect(findItem(cl, 'regression')?.done).toBe(true) // uppercase X
    expect(findItem(cl, 'quarterly')?.done).toBe(false)
  })

  it('computes week progress over W1-W4 only', () => {
    const progress = weekProgress(parseChecklist(FULL))
    expect(progress).toEqual([
      { id: 'W1', done: 3, total: 4 },
      { id: 'W2', done: 0, total: 3 },
      { id: 'W3', done: 0, total: 3 },
      { id: 'W4', done: 0, total: 3 },
    ])
  })

  it('counts unknown keys and keyless items toward progress', () => {
    const cl = parseChecklist(`## W1 - Stuff
- [x] custom-thing: something eric added
- [ ] a keyless free-text item
`)
    expect(cl.weeks[0].items).toHaveLength(2)
    expect(cl.weeks[0].items[1].key).toBe('')
    expect(weekProgress(cl)).toEqual([{ id: 'W1', done: 1, total: 2 }])
  })

  it('handles tier-omitted sections (foundation has no W2)', () => {
    const cl = parseChecklist(`# Checklist - Bloom - 2026-06

## W1 - Maintain and Measure
- [x] maintenance: done
- [ ] snapshot: pending

## W3 - Optimize and Ship
- [ ] ship: merged and smoke tested

## W4 - Report and Communicate
- [ ] report: delivered
`)
    expect(cl.weeks.map((w) => w.id)).toEqual(['W1', 'W3', 'W4'])
    expect(findItem(cl, 'briefs')).toBeNull()
  })

  it('collects deferred items separately', () => {
    const cl = parseChecklist(`# Checklist - X - 2026-07

## Deferred from last month
- [ ] pages: two service pages held for photos

## W1 - Maintain and Measure
- [ ] maintenance: run
`)
    expect(cl.deferred).toHaveLength(1)
    expect(cl.weeks[0].items).toHaveLength(1)
    // Deferred items never satisfy week lookups
    expect(findItem(cl, 'pages')).toBeNull()
  })

  it('ignores items outside any section and unknown sections', () => {
    const cl = parseChecklist(`- [ ] stray: before any heading

## Notes
- [ ] inside an unknown section

## W1 - Week
- [ ] maintenance: real item
`)
    expect(cl.weeks).toHaveLength(1)
    expect(cl.weeks[0].items).toHaveLength(1)
  })

  it('returns an empty structure for empty text', () => {
    const cl = parseChecklist('')
    expect(cl.weeks).toEqual([])
    expect(cl.title).toBeNull()
    expect(weekProgress(cl)).toEqual([])
  })

  it('parses CRLF files', () => {
    const cl = parseChecklist('## W1 - A\r\n- [x] maintenance: done\r\n')
    expect(findItem(cl, 'maintenance')?.done).toBe(true)
  })
})
