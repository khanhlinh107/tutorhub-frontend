import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Dialog } from '../../components/Dialog'
import { formatDate, formatDateTime } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { tuitionApi, type InvoiceDetail, type PaymentLine } from './api'
import { CancelForm } from './CancelForm'
import { METHOD_LABELS } from './describe'
import { useRefreshTuition } from './useRefreshTuition'

export function PaymentsCard({ invoice, onDone }: { invoice: InvoiceDetail; onDone: (message: string) => void }) {
  const [cancelling, setCancelling] = useState<PaymentLine>()
  const refresh = useRefreshTuition()
  const cancel = useMutation({
    mutationFn: (reason: string) => tuitionApi.cancelPayment({ id: cancelling!.id, reason }),
    onSuccess: async ({ receiptNo }) => {
      await refresh()
      setCancelling(undefined)
      onDone(`Đã hủy khoản thu ${receiptNo}.`)
    },
  })
  return (
    <section className="card">
      <h2>Các lần thu</h2>
      {invoice.payments.length === 0 && <p className="muted">Chưa thu lần nào.</p>}
      <ul className="list">
        {invoice.payments.map((payment) => {
          const cancelled = payment.status === 'CANCELLED'
          return (
            <li key={payment.id} className={cancelled ? 'no-print' : undefined}>
              <div>
                <strong className={cancelled ? 'is-struck' : undefined}>
                  {formatMoney(payment.amount)} · {METHOD_LABELS[payment.method].toLowerCase()}
                </strong>
                {cancelled && <span className="badge">Đã hủy</span>}
                <small className="muted">
                  {payment.receiptNo} · thu ngày {formatDate(payment.paidOn)} ·{' '}
                  {payment.recordedBy ? `${payment.recordedBy} ghi` : 'tự động khớp'} {formatDateTime(payment.recordedAt)}
                </small>
                {payment.note && <small className="muted">Ghi chú: {payment.note}</small>}
                {cancelled && <small className="muted">Lý do hủy: {payment.cancelReason}</small>}
              </div>
              <div className="actions no-print">
                {!cancelled && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    aria-label={`Hủy khoản thu ${payment.receiptNo}`}
                    onClick={() => {
                      cancel.reset()
                      setCancelling(payment)
                    }}
                  >
                    Hủy khoản thu
                  </button>
                )}
                <Link
                  className="btn btn-secondary"
                  to={`/receipts/${payment.id}`}
                  aria-label={`Xem biên lai ${payment.receiptNo}`}
                >
                  Biên lai
                </Link>
              </div>
            </li>
          )
        })}
      </ul>
      {cancelling && (
        <Dialog title={`Hủy khoản thu ${cancelling.receiptNo}?`} onClose={() => setCancelling(undefined)}>
          <CancelForm
            placeholder="Ví dụ: ghi nhầm phiếu"
            submitLabel="Hủy khoản thu"
            cancel={cancel}
            onClose={() => setCancelling(undefined)}
          >
            Chỉ dùng khi ghi nhầm. {formatMoney(cancelling.amount)} được cộng lại vào số còn nợ, biên lai vẫn lưu trong
            lịch sử với chữ Đã hủy.
            {cancelling.fromGateway && ' Giao dịch ngân hàng của khoản này quay lại mục Cần xử lý trong trang Thanh toán.'}
          </CancelForm>
        </Dialog>
      )}
    </section>
  )
}
