import { formatDayMonth } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import type { Discount } from '../classes/api'
import type { FeeType, InvoiceLesson, InvoiceState, PaymentMethod } from './api'

export const FEE_TYPE_LABELS: Record<FeeType, string> = { MONTHLY: 'Theo tháng', PER_SESSION: 'Theo buổi' }

export const METHOD_LABELS: Record<PaymentMethod, string> = { CASH: 'Tiền mặt', TRANSFER: 'Chuyển khoản' }

export const INVOICE_STATES: Record<InvoiceState, { label: string; badge: string }> = {
  UNPAID: { label: 'Chưa đóng', badge: '' },
  PARTIAL: { label: 'Đóng một phần', badge: 'badge-warn' },
  PAID: { label: 'Đã đóng', badge: 'badge-ok' },
  DRAFT: { label: 'Bản nháp', badge: '' },
  CANCELLED: { label: 'Đã hủy', badge: '' },
}

/** 800.000đ/tháng */
export const feeText = ({ feeType, unitPrice }: { feeType: FeeType; unitPrice: number }) =>
  `${formatMoney(unitPrice)}/${feeType === 'MONTHLY' ? 'tháng' : 'buổi'}`

/** Giảm 10%, or nothing without a discount. */
export function discountText({ type, value }: Discount): string {
  if (type === 'NONE') return ''
  return type === 'PERCENT' ? `Giảm ${value}%` : `Giảm ${formatMoney(value)} mỗi tháng`
}

const OUTCOMES: { value: InvoiceLesson['outcome']; label: string }[] = [
  { value: 'CANCELLED', label: 'Lớp nghỉ' },
  { value: 'ABSENT_EXCUSED', label: 'Vắng có phép' },
  { value: 'ABSENT_UNEXCUSED', label: 'Vắng không phép' },
  { value: 'LATE', label: 'Đi muộn' },
]

const listDays = (lessons: InvoiceLesson[]) => lessons.map(({ date }) => formatDayMonth(date)).join(', ')

/** Explains to a family which lessons are charged: "Vắng không phép 25/01, vẫn tính tiền". */
export function lessonNotes(lessons: InvoiceLesson[], lessonCount: number): string[] {
  const notes = OUTCOMES.flatMap(({ value, label }) => {
    const all = lessons.filter(({ outcome }) => outcome === value)
    const plain = all.filter(({ madeUpOn }) => madeUpOn === null)
    return [
      ...all.flatMap(({ date, madeUpOn }) =>
        madeUpOn ? [`${label} ${formatDayMonth(date)}, đã học bù ${formatDayMonth(madeUpOn)}`] : [],
      ),
      ...[true, false].flatMap((charged) => {
        const days = plain.filter((lesson) => lesson.charged === charged)
        return days.length > 0 ? [`${label} ${listDays(days)}, ${charged ? 'vẫn' : 'không'} tính tiền`] : []
      }),
    ]
  })
  if (lessons.length < lessonCount) notes.unshift(`Ở trong lớp ${lessons.length}/${lessonCount} buổi của tháng`)
  return notes.length > 0 ? notes : ['Đi học đủ']
}
