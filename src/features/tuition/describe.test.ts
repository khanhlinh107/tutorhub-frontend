import { describe, expect, it } from 'vitest'
import type { InvoiceLesson } from './api'
import { discountText, feeText, lessonNotes } from './describe'

const lesson = (day: number, outcome: InvoiceLesson['outcome'], charged = true, madeUpOn?: string): InvoiceLesson => ({
  date: `2027-01-${String(day).padStart(2, '0')}`,
  outcome,
  charged,
  madeUpOn: madeUpOn ?? null,
})

describe('tuition in words', () => {
  it('names prices and discounts', () => {
    expect(feeText({ feeType: 'MONTHLY', unitPrice: 800_000 })).toBe('800.000đ/tháng')
    expect(feeText({ feeType: 'PER_SESSION', unitPrice: 120_000 })).toBe('120.000đ/buổi')
    expect(discountText({ type: 'NONE', value: 0 })).toBe('')
    expect(discountText({ type: 'PERCENT', value: 10 })).toBe('Giảm 10%')
    expect(discountText({ type: 'AMOUNT', value: 50_000 })).toBe('Giảm 50.000đ mỗi tháng')
  })

  it('explains which lessons are charged and why', () => {
    expect(lessonNotes([lesson(5, 'PRESENT'), lesson(7, 'PRESENT')], 2)).toEqual(['Đi học đủ'])
    expect(lessonNotes([lesson(14, 'PRESENT')], 8)).toEqual(['Ở trong lớp 1/8 buổi của tháng'])
    expect(
      lessonNotes(
        [
          lesson(4, 'CANCELLED', false),
          lesson(6, 'CANCELLED', true, '2027-01-10'),
          lesson(11, 'ABSENT_EXCUSED', true, '2027-01-16'),
          lesson(12, 'ABSENT_EXCUSED', false),
          lesson(13, 'ABSENT_EXCUSED', false),
          lesson(19, 'ABSENT_UNEXCUSED'),
          lesson(20, 'LATE'),
        ],
        7,
      ),
    ).toEqual([
      'Lớp nghỉ 06/01, đã học bù 10/01',
      'Lớp nghỉ 04/01, không tính tiền',
      'Vắng có phép 11/01, đã học bù 16/01',
      'Vắng có phép 12/01, 13/01, không tính tiền',
      'Vắng không phép 19/01, vẫn tính tiền',
      'Đi muộn 20/01, vẫn tính tiền',
    ])
  })
})
