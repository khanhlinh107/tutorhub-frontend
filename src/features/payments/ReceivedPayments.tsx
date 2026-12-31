import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { SelectField } from '../../components/Field'
import { Pager } from '../../components/Pager'
import { Loaded } from '../../components/QueryState'
import { formatMonth, monthsBack } from '../../lib/dates'
import { formatDate, thisMonth } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { METHOD_LABELS } from '../tuition/describe'
import { receivedPayments, type ReceivedPayment } from './api'
import { describeTotal } from './describe'

const MONTHS_SHOWN = 12

/** All money received in a month, by cash and transfer. */
export function ReceivedPayments({
  month,
  page,
  onMonth,
  onPage,
}: {
  month: string
  page: number
  onMonth: (month: string) => void
  onPage: (page: number) => void
}) {
  const query = useQuery({ ...receivedPayments(month, page), placeholderData: keepPreviousData })
  return (
    <>
      <form className="inline-form filters" onSubmit={(event) => event.preventDefault()}>
        <SelectField label="Tháng nhận tiền" value={month} onChange={(event) => onMonth(event.target.value)}>
          {monthsBack(thisMonth(), MONTHS_SHOWN).map((value) => (
            <option key={value} value={value}>
              {formatMonth(value)}
            </option>
          ))}
        </SelectField>
      </form>
      <Loaded query={query}>
        {(data) =>
          data.total === 0 ? (
            <p className="card muted">{formatMonth(data.month)} chưa nhận khoản nào.</p>
          ) : (
            <>
              <p className="muted" role="status">
                {describeTotal(data)}
              </p>
              <PaymentTable items={data.items} />
              <Pager page={data.page} size={data.size} total={data.total} onChange={onPage} />
            </>
          )
        }
      </Loaded>
    </>
  )
}

export function PaymentTable({ items }: { items: ReceivedPayment[] }) {
  return (
    <div className="card row-table payment-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Học sinh</th>
            <th scope="col">Ngày thu</th>
            <th scope="col">Phiếu</th>
            <th scope="col">Hình thức</th>
            <th scope="col">Xác nhận bởi</th>
            <th scope="col" className="number">
              Số tiền
            </th>
            <th scope="col">
              <span className="visually-hidden">Biên lai</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((payment) => (
            <tr key={payment.id}>
              <th scope="row">
                {payment.studentName}
                <small className="muted">{payment.className}</small>
              </th>
              <td>{formatDate(payment.paidOn)}</td>
              <td>
                <Link to={`/invoices/${payment.invoiceId}`}>{payment.invoiceCode}</Link>
              </td>
              <td className="cell-method">{METHOD_LABELS[payment.method]}</td>
              <td className="wide-only">{payment.recordedBy ?? 'Tự động khớp'}</td>
              <td className="number cell-amount">{formatMoney(payment.amount)}</td>
              <td className="cell-action">
                <Link
                  className="btn btn-secondary"
                  to={`/receipts/${payment.id}`}
                  aria-label={`Biên lai ${payment.receiptNo}`}
                >
                  Biên lai
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
