import { formatDayMonth } from '../../lib/dates'
import type { InvoiceRow } from './api'
import { INVOICE_STATES } from './describe'

export function StateBadge({ state, overdue, dueDate }: Pick<InvoiceRow, 'state' | 'overdue' | 'dueDate'>) {
  const { label, badge } = INVOICE_STATES[state]
  return (
    <>
      <span className={`badge ${badge}`}>{label}</span>
      {overdue && <small className="overdue">Quá hạn {formatDayMonth(dueDate)}</small>}
    </>
  )
}
