import { describe, expect, it } from 'vitest'
import { parseRoadmap } from './roadmap'

describe('parseRoadmap', () => {
  it('parses sections with priorities and counts opens file-wide', () => {
    const r = parseRoadmap(`# Roadmap - Cedar & Stone Builders

## 2026-05 - site-performance-audit
- [x] P1: hero image missing priority prop - src/app/page.tsx
- [ ] P2: gallery route ships 400kb of client JS - /portfolio

## 2026-06 - aeo-topical-map
- [ ] P1: "cost to build a custom home in san jose" - new /guides page
- [ ] P3: comparison page vs tract builders - /guides/custom-vs-tract
`)
    expect(r.openCount).toBe(3)
    // newest first
    expect(r.sections.map((s) => s.month)).toEqual(['2026-06', '2026-05'])
    expect(r.sections[1].source).toBe('site-performance-audit')
    expect(r.sections[1].items[0]).toEqual({
      text: 'hero image missing priority prop - src/app/page.tsx',
      done: true,
      priority: 1,
    })
    expect(r.sections[0].items[1].priority).toBe(3)
  })

  it('counts loose unchecked items outside sections', () => {
    const r = parseRoadmap(`# Roadmap - X

- [ ] a loose item Eric typed by hand

## 2026-07 - wcag-accessibility-audit
- [ ] P1: contrast on muted buttons - components/ui
`)
    expect(r.openCount).toBe(2)
    expect(r.sections).toHaveLength(1)
    expect(r.sections[0].items).toHaveLength(1)
  })

  it('tolerates en/em dashes in section headings', () => {
    const r = parseRoadmap('## 2026-07 — ai-visibility-audit\n- [ ] P1: llms.txt missing - /\n')
    expect(r.sections[0].source).toBe('ai-visibility-audit')
  })

  it('items without a P-prefix keep full text and null priority', () => {
    const r = parseRoadmap('## 2026-07 - aeo-topical-map\n- [ ] plain finding text\n')
    expect(r.sections[0].items[0]).toEqual({
      text: 'plain finding text',
      done: false,
      priority: null,
    })
  })
})
