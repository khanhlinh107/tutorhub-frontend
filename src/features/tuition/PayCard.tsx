import { Link } from 'react-router-dom'
import { formatDate } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { BANKS } from '../organization/api'
import type { InvoiceDetail } from './api'
import { QrCode } from './QrCode'
import { StateBadge } from './StateBadge'

/** How much is left and how to pay it. */
export function PayCard({
  invoice,
  onRecord,
  onTryTransfer,
  onChangeDueDate,
}: {
  invoice: InvoiceDetail
  onRecord: () => void
  /** Only with the test gateway. */
  onTryTransfer?: () => void
  onChangeDueDate: () => void
}) {
  const { transfer, remaining } = invoice
  return (
    <section className="card pay-card">
      <div className="card-header">
        <h2>Còn phải đóng</h2>
        <div>
          <StateBadge {...invoice} />
        </div>
      </div>
      <strong className="amount">{formatMoney(remaining)}</strong>
      {remaining > 0 && (
        <>
          {transfer ? (
            <>
              <figure>
                <QrCode text={transfer.qr} label={`Mã VietQR chuyển ${formatMoney(transfer.amount)}`} />
                <figcaption className="muted">Quét bằng ứng dụng ngân hàng</figcaption>
              </figure>
              <dl className="lines">
                <div>
                  <dt>Ngân hàng</dt>
                  <dd>{BANKS[transfer.bankBin] ?? `Mã ${transfer.bankBin}`}</dd>
                </div>
                <div>
                  <dt>Số tài khoản</dt>
                  <dd>{transfer.accountNo}</dd>
                </div>
                <div>
                  <dt>Chủ tài khoản</dt>
                  <dd>{transfer.accountName}</dd>
                </div>
                <div>
                  <dt>Nội dung</dt>
                  <dd>{transfer.content}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="muted no-print">
              Chưa có tài khoản nhận tiền nên phiếu chưa có mã QR.{' '}
              <Link to="/organization">Thêm tài khoản ngân hàng</Link>
            </p>
          )}
          <dl className="lines">
            <div>
              <dt>Hạn đóng</dt>
              <dd>
                {formatDate(invoice.dueDate)}{' '}
                <button type="button" className="link-button no-print" onClick={onChangeDueDate}>
                  Đổi hạn
                </button>
              </dd>
            </div>
          </dl>
          <button type="button" className="btn btn-block no-print" onClick={onRecord}>
            Ghi thu tiền
          </button>
          {onTryTransfer && transfer && (
            <button type="button" className="btn btn-secondary btn-block no-print" onClick={onTryTransfer}>
              Thử chuyển khoản
            </button>
          )}
        </>
      )}
    </section>
  )
}
