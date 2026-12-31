import { Link } from 'react-router-dom'
import { monthNumber, weekdayOf } from '../../lib/dates'
import { formatMoney, formatSigned } from '../../lib/money'
import type { InvoiceDetail, InvoiceLesson } from './api'
import { discountText, lessonNotes } from './describe'

const OUTCOMES: Record<InvoiceLesson['outcome'], string> = {
  PRESENT: 'Có mặt',
  LATE: 'Đi muộn',
  ABSENT_EXCUSED: 'Có phép',
  ABSENT_UNEXCUSED: 'Không phép',
  CANCELLED: 'Lớp nghỉ',
}

/** Everything a family needs to check the amount on their own. */
export function CalculationCard({ invoice }: { invoice: InvoiceDetail }) {
  const { fee, lessons, lessonCount, chargedCount, discount, discountAmount, adjustments, adjustedLater } = invoice
  const monthly = fee.feeType === 'MONTHLY'
  return (
    <section className="card">
      <h2>Cách tính</h2>
      <ul className="lesson-days" aria-label="Các buổi học">
        {lessons.map(({ date, outcome, madeUpOn, charged }) => (
          <li key={date} className={charged ? 'is-charged' : undefined}>
            <small>{weekdayOf(date).short}</small>
            <strong>{date.slice(8)}</strong>
            <small>{OUTCOMES[outcome]}</small>
            {madeUpOn && <small>Đã bù</small>}
            <span className="visually-hidden">{charged ? 'tính tiền' : 'không tính tiền'}</span>
          </li>
        ))}
      </ul>
      <p className="muted">
        {chargedCount === lessonCount
          ? `Cả ${lessonCount} buổi được tính tiền.`
          : `${chargedCount} trong ${lessonCount} buổi được tính tiền.`}{' '}
        {lessonNotes(lessons, lessonCount).join('. ')}.
      </p>
      <dl className="lines">
        <div>
          <dt>{monthly ? 'Giá tháng' : 'Giá một buổi'}</dt>
          <dd>{formatMoney(fee.unitPrice)}</dd>
        </div>
        <div>
          <dt>{monthly ? 'Buổi tính tiền ÷ buổi trong kỳ' : 'Buổi tính tiền'}</dt>
          <dd>{monthly ? `${chargedCount} ÷ ${lessonCount}` : chargedCount}</dd>
        </div>
        <div>
          <dt>Học phí</dt>
          <dd>{formatMoney(invoice.tuition)}</dd>
        </div>
        {discountAmount > 0 && (
          <div>
            <dt>{discountText(discount)}</dt>
            <dd>−{formatMoney(discountAmount)}</dd>
          </div>
        )}
        {adjustments.map(({ invoiceId, code, month, amount }) => (
          <div key={invoiceId}>
            <dt>
              Điều chỉnh tháng {monthNumber(month)} (<Link to={`/invoices/${invoiceId}`}>{code}</Link>)
            </dt>
            <dd>{formatSigned(amount)}</dd>
          </div>
        ))}
        <div className="is-total">
          <dt>Phải đóng</dt>
          <dd>{formatMoney(invoice.total)}</dd>
        </div>
      </dl>
      {adjustedLater.map(({ invoiceId, code, month, amount }) => (
        <p key={invoiceId} className="muted no-print">
          Điểm danh của tháng này đã thay đổi sau khi phát hành. {formatSigned(amount)} được tính vào phiếu{' '}
          <Link to={`/invoices/${invoiceId}`}>{code}</Link> của tháng {monthNumber(month)}.
        </p>
      ))}
    </section>
  )
}
