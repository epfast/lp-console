import { describe, expect, it } from 'vitest'
import { fmtDate, fmtMonth, prevMonth, repoHttpUrl } from './format'

describe('format', () => {
  it('formats months and dates', () => {
    expect(fmtMonth('2026-07')).toBe('Jul 2026')
    expect(fmtDate('2026-07-02')).toBe('Jul 2, 2026')
    expect(fmtDate('2026-07-02T06:31:04Z')).toBe('Jul 2, 2026')
  })

  it('computes previous months across year boundaries', () => {
    expect(prevMonth('2026-07')).toBe('2026-06')
    expect(prevMonth('2026-01')).toBe('2025-12')
  })

  it('converts repo urls', () => {
    expect(repoHttpUrl('git@github.com:lumierepixel/example-dental.git')).toBe(
      'https://github.com/lumierepixel/example-dental',
    )
    expect(repoHttpUrl('https://github.com/x/y.git')).toBe('https://github.com/x/y')
    expect(repoHttpUrl(null)).toBeNull()
    expect(repoHttpUrl('not a repo')).toBeNull()
  })
})
