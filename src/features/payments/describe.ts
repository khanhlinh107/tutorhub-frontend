import { formatMonth } from '../../lib/dates'
import { formatDate, thisMonth } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import type { BankTransfer, NotificationResult, ReceivedPayments } from './api'

/** Từ 01/02/2027 đã nhận 39 khoản, tổng 33.527.000đ */
export function describeTotal({ month, total, amount }: ReceivedPayments): string {
  const since = month === thisMonth() ? `Từ ${formatDate(`${month}-01`)}` : formatMonth(month)
  return `${since} đã nhận ${total} khoản, tổng ${formatMoney(amount)}`
}

interface Situation {
  /** What the invoice named in the transfer looks like now; null when no invoice was found. */
  invoice: string | null
  badge: string
  tone: 'badge-warn' | 'badge-error'
  /** Label of the button that records the money for that invoice; missing when it owes nothing. */
  record?: string
}

/** Why a transfer waits for the owner. */
export function situationOf({ invoice, unmatched, maybeRecorded }: BankTransfer): Situation {
  if (!invoice) return { invoice: null, badge: 'Chưa khớp phiếu', tone: 'badge-error' }
  if (invoice.state === 'CANCELLED') return { invoice: 'đã hủy', badge: 'Phiếu đã hủy', tone: 'badge-error' }
  if (invoice.remaining === 0) return { invoice: 'đã đóng đủ', badge: 'Đã đóng đủ', tone: 'badge-warn' }
  const owed = { invoice: `còn ${formatMoney(invoice.remaining)}`, tone: 'badge-warn' as const }
  if (unmatched < invoice.remaining) return { ...owed, badge: 'Lệch số tiền', record: 'Ghi là đóng một phần' }
  if (unmatched > invoice.remaining) {
    return { ...owed, badge: 'Lệch số tiền', record: `Ghi ${formatMoney(invoice.remaining)} vào phiếu này` }
  }
  return { ...owed, badge: maybeRecorded ? 'Có thể đã ghi' : 'Chờ xác nhận', record: 'Ghi vào phiếu này' }
}

const RESULTS: Record<NotificationResult, string> = {
  MATCHED: 'Giao dịch đã khớp phiếu và có biên lai.',
  PENDING: 'Giao dịch chưa khớp được, đang chờ trong trang Thanh toán, mục Cần xử lý.',
  DUPLICATE: 'Thông báo bị bỏ qua vì đã nhận giao dịch này rồi.',
  REFUSED: 'Thông báo bị từ chối vì sai chữ ký. Không có gì được ghi.',
}

/** What happened to the notifications of a test transfer. */
export function describeResults(results: NotificationResult[]): string {
  if (results.length === 0) {
    return 'Thông báo đã bị mất trên đường. Bấm “Lấy lại giao dịch thiếu” trong trang Thanh toán để tìm lại.'
  }
  if (results.length === 1) return RESULTS[results[0]]
  return results.map((result, i) => `Lần ${i + 1}: ${RESULTS[result]}`).join(' ')
}

export function describeSync({ received, matched }: { received: number; matched: number }): string {
  if (received === 0) return 'Không thiếu giao dịch nào trong 30 ngày qua.'
  const waiting = received - matched
  return [
    `Đã lấy lại ${received} giao dịch.`,
    matched > 0 && `${matched} khoản đã khớp phiếu và có biên lai.`,
    waiting > 0 && `${waiting} khoản đang chờ bạn xử lý.`,
  ]
    .filter(Boolean)
    .join(' ')
}
