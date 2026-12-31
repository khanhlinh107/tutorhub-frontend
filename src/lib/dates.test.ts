import { describe, expect, it } from 'vitest'
import { addDays, addMonths, isMonth, monthsBack } from './dates'

describe('months', () => {
  it('crosses the end of a year', () => {
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-02', -14)).toBe('2025-12')
    expect(monthsBack('2027-02', 3)).toEqual(['2027-02', '2027-01', '2026-12'])
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('only accepts real months from an address', () => {
    expect(isMonth('2027-01')).toBe(true)
    for (const value of [null, '', '2027-13', '2027-00', '2027-1', 'owing']) expect(isMonth(value)).toBe(false)
  })
})
