import { describe, expect, it } from 'vitest'
import { addMonths, monthNumber } from '../../lib/dates'
import { formatDate, thisMonth } from '../../lib/form'
import type { InvoiceRow } from '../tuition/api'
import type { BankTransfer } from './api'
import { describeResults, describeSync, describeTotal, situationOf } from './describe'

const transfer = (unmatched: number, invoice: Partial<InvoiceRow> | null, maybeRecorded = false) =>
  ({ unmatched, invoice, maybeRecorded }) as BankTransfer
const owing = (remaining: number) => ({ remaining, state: 'UNPAID' }) as const

describe('why a transfer waits', () => {
  it.each([
    ['no invoice was named', transfer(500_000, null), 'Chưa khớp phiếu', undefined],
    ['the invoice was cancelled', transfer(500_000, { remaining: 0, state: 'CANCELLED' }), 'Phiếu đã hủy', undefined],
    ['nothing is owed any more', transfer(500_000, { remaining: 0, state: 'PAID' }), 'Đã đóng đủ', undefined],
    ['too little arrived', transfer(500_000, owing(889_000)), 'Lệch số tiền', 'Ghi là đóng một phần'],
    ['too much arrived', transfer(900_000, owing(889_000)), 'Lệch số tiền', 'Ghi 889.000đ vào phiếu này'],
    ['it may be recorded already', transfer(500_000, owing(500_000), true), 'Có thể đã ghi', 'Ghi vào phiếu này'],
    ['a payment was cancelled', transfer(500_000, owing(500_000)), 'Chờ xác nhận', 'Ghi vào phiếu này'],
  ])('%s', (_, waiting, badge, record) => {
    const situation = situationOf(waiting)
    expect(situation.badge).toBe(badge)
    expect(situation.record).toBe(record)
  })
})

describe('results in words', () => {
  it('tells every notification of a test transfer apart', () => {
    expect(describeResults([])).toContain('bị mất trên đường')
    expect(describeResults(['REFUSED'])).toBe('Thông báo bị từ chối vì sai chữ ký. Không có gì được ghi.')
    expect(describeResults(['MATCHED', 'DUPLICATE'])).toBe(
      'Lần 1: Giao dịch đã khớp phiếu và có biên lai. Lần 2: Thông báo bị bỏ qua vì đã nhận giao dịch này rồi.',
    )
  })

  it('counts what was missing and what still needs a decision', () => {
    expect(describeSync({ received: 0, matched: 0 })).toBe('Không thiếu giao dịch nào trong 30 ngày qua.')
    expect(describeSync({ received: 1, matched: 1 })).toBe(
      'Đã lấy lại 1 giao dịch. 1 khoản đã khớp phiếu và có biên lai.',
    )
    expect(describeSync({ received: 3, matched: 1 })).toBe(
      'Đã lấy lại 3 giao dịch. 1 khoản đã khớp phiếu và có biên lai. 2 khoản đang chờ bạn xử lý.',
    )
  })

  it('says since when money of the current month is counted', () => {
    const received = { total: 2, amount: 1_389_000, items: [], page: 0, size: 20 }
    const earlier = addMonths(thisMonth(), -1)
    expect(describeTotal({ ...received, month: thisMonth() })).toBe(
      `Từ ${formatDate(`${thisMonth()}-01`)} đã nhận 2 khoản, tổng 1.389.000đ`,
    )
    expect(describeTotal({ ...received, month: earlier })).toBe(
      `Tháng ${monthNumber(earlier)} đã nhận 2 khoản, tổng 1.389.000đ`,
    )
  })
})
