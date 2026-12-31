import { Link, useLocation } from 'react-router-dom'
import { monthNumber } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { hueOf } from '../schedule/hue'
import type { InvoiceRow } from './api'
import { StateBadge } from './StateBadge'

/** What the page around the table already says is left out of it. */
export function InvoiceTable({
  items,
  hide,
}: {
  items: InvoiceRow[]
  hide: { student?: boolean; class?: boolean; month?: boolean }
}) {
  const { pathname, search } = useLocation()
  return (
    <div className="card row-table invoice-table">
      <table>
        <thead>
          <tr>
            <th scope="col">{hide.student ? 'Phiếu' : 'Học sinh'}</th>
            {!hide.class && <th scope="col">Lớp</th>}
            {!hide.month && <th scope="col">Kỳ</th>}
            <th scope="col" className="number wide-only">
              Phải đóng
            </th>
            <th scope="col" className="number wide-only">
              Đã đóng
            </th>
            <th scope="col" className="number">
              Còn nợ
            </th>
            <th scope="col">Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {items.map((invoice) => (
            <tr key={invoice.id}>
              <th scope="row">
                <Link to={`/invoices/${invoice.id}`} state={{ back: pathname + search }}>
                  {hide.student ? invoice.code : invoice.studentName}
                </Link>
                {!hide.student && <small className="muted">{invoice.code}</small>}
              </th>
              {!hide.class && (
                <td className={`cell-class ${hueOf(invoice.subject)}`}>
                  <span className="dot" />
                  {invoice.className}
                </td>
              )}
              {!hide.month && <td>{monthNumber(invoice.month)}</td>}
              <td className="number wide-only">{formatMoney(invoice.total)}</td>
              <td className="number wide-only">{formatMoney(invoice.paid)}</td>
              <td className={`number cell-owed ${invoice.remaining > 0 ? 'is-owed' : ''}`}>
                {invoice.remaining > 0 ? (
                  <>
                    <span className="phone-only">còn </span>
                    {formatMoney(invoice.remaining)}
                  </>
                ) : (
                  <>
                    <span className="wide-only">{formatMoney(0)}</span>
                    <span className="phone-only">{formatMoney(invoice.total)}</span>
                  </>
                )}
              </td>
              <td className="cell-state">
                <StateBadge {...invoice} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
