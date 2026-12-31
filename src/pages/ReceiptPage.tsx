import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { WarningAlert } from '../components/Alert'
import { Loaded } from '../components/QueryState'
import { tuitionApi, type Receipt } from '../features/tuition/api'
import { METHOD_LABELS } from '../features/tuition/describe'
import { monthNumber } from '../lib/dates'
import { formatDate, formatDateTime } from '../lib/form'
import { amountInWords, formatMoney } from '../lib/money'

export function ReceiptPage() {
  const { id = '' } = useParams()
  const query = useQuery({ queryKey: ['invoices', 'receipt', id], queryFn: () => tuitionApi.receipt(id) })
  return <Loaded query={query}>{(receipt) => <Content receipt={receipt} />}</Loaded>
}

function Content({ receipt }: { receipt: Receipt }) {
  const cancelled = receipt.status === 'CANCELLED'
  const lines = [
    ['Học sinh', `${receipt.studentName} (${receipt.studentCode})`],
    ['Lớp và kỳ', `${receipt.className} · tháng ${monthNumber(receipt.month)}`],
    ['Phiếu học phí', receipt.invoiceCode],
    ['Hình thức', METHOD_LABELS[receipt.method]],
    ['Ngày thu', formatDate(receipt.paidOn)],
    ['Người ghi', `${receipt.recordedBy ?? 'Tự động khớp'}, ${formatDateTime(receipt.recordedAt)}`],
    ...(receipt.note ? [['Ghi chú', receipt.note]] : []),
    ['Còn nợ sau khi thu', formatMoney(receipt.remainingAfter)],
  ]
  return (
    <>
      <p className="no-print">
        <Link to={`/invoices/${receipt.invoiceId}`}>← Phiếu {receipt.invoiceCode}</Link>
      </p>
      {cancelled && (
        <WarningAlert>
          Khoản thu này đã bị hủy ngày {formatDate(receipt.cancelledAt!)}. Lý do: {receipt.cancelReason}
        </WarningAlert>
      )}
      <article className="card receipt">
        <header>
          <div>
            <strong>{receipt.organizationName}</strong>
            <small className="muted">Biên lai số {receipt.receiptNo}</small>
          </div>
          <span className={`badge ${cancelled ? 'badge-error' : 'badge-ok'}`}>
            {cancelled ? 'Đã hủy' : 'Đã xác nhận'}
          </span>
        </header>
        <h1>Biên lai thu học phí</h1>
        <strong className="amount">{formatMoney(receipt.amount)}</strong>
        <p className="muted">{amountInWords(receipt.amount)}</p>
        <dl className="lines">
          {lines.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="signatures print-only">
          <span>Người nộp tiền</span>
          <span>Người thu tiền</span>
        </div>
        <button type="button" className="btn no-print" onClick={() => window.print()}>
          In hoặc lưu PDF
        </button>
      </article>
    </>
  )
}
