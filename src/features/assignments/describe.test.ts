import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatDuration, formatScore, parseScore, scoreProblem, stateOf, timeLeft } from './describe'

afterEach(() => vi.useRealTimers())

describe('scores', () => {
  it('reads what a teacher types, with a comma or a point', () => {
    expect(['8,5', '8.25', ' 10 ', '0'].map((text) => parseScore(text))).toEqual([8.5, 8.25, 10, 0])
    for (const text of ['', '8,555', '-1', '8,', 'tám', '1e1']) expect(parseScore(text)).toBeUndefined()
    expect(formatScore(8.5)).toBe('8,5')
  })

  it('explains a score that does not fit', () => {
    expect(scoreProblem('10', 10)).toBe('')
    expect(scoreProblem('', 10)).toBe('') // the field itself is required
    expect(scoreProblem('10,5', 10)).toContain('Nhập số từ 0 đến 10')
    expect(scoreProblem('8,555', 10)).toContain('tối đa hai chữ số thập phân')
  })
})

describe('time', () => {
  it.each([
    [45, '45 phút'],
    [60, '1 giờ'],
    [72, '1 giờ 12 phút'],
    [1440, '1 ngày'],
    [3070, '2 ngày 3 giờ'],
  ])('writes %i minutes as %s', (minutes, text) => expect(formatDuration(minutes)).toBe(text))

  it('counts days until the deadline, and hours and minutes on the last day', () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T01:00:00Z') }) // 08:00 in Vietnam
    expect(timeLeft('2027-01-05T21:00:00')).toBe('còn 5 ngày')
    expect(timeLeft('2027-01-01T00:30:00')).toBe('còn 1 ngày')
    expect(timeLeft('2026-12-31T21:00:00')).toBe('còn 13 giờ')
    expect(timeLeft('2026-12-31T08:30:00')).toBe('còn 30 phút')
    expect(timeLeft('2026-12-31T08:00:00')).toBe('sắp hết hạn')
  })

  it('tells work that is still accepted from work that is late', () => {
    expect(stateOf({ status: 'PUBLISHED', overdue: false }).label).toBe('Đang nhận bài')
    expect(stateOf({ status: 'PUBLISHED', overdue: true }).label).toBe('Đã quá hạn')
    expect(stateOf({ status: 'CLOSED', overdue: true }).label).toBe('Đã đóng')
  })
})
