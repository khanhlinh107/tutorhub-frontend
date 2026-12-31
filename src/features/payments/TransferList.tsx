import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { PagedList } from '../../components/PagedList'
import { formatDateTime } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { CancelForm } from '../tuition/CancelForm'
import { bankTransfers, type BankTransfer, type Resolution } from './api'
import { situationOf } from './describe'
import { MatchDialog } from './MatchDialog'
import { useResolveTransfer } from './useResolveTransfer'

interface ListProps {
  page: number
  onPage: (page: number) => void
  onDone: (message: ReactNode) => void
}

/** Transfers that wait for the owner, with everything they can do about them. */
export function WaitingTransfers({ page, onPage, onDone }: ListProps) {
  const [open, setOpen] = useState<{ dialog: 'match' | 'reject'; transfer: BankTransfer }>()
  const query = useQuery({ ...bankTransfers('PENDING', page), placeholderData: keepPreviousData })
  const finish = (transfer: BankTransfer, input: Resolution) => {
    setOpen(undefined)
    onDone(describeDecision(transfer, input))
  }
  const record = useResolveTransfer(finish)
  const reject = useResolveTransfer(finish)
  return (
    <section className="card transfers">
      <ErrorAlert error={record.error} />
      <PagedList query={query} onPage={onPage} empty="Không có giao dịch nào cần xử lý.">
        {(transfer) => (
          <WaitingTransfer
            transfer={transfer}
            busy={record.isPending}
            onRecord={record.mutate}
            onOpen={(dialog) => {
              record.reset()
              reject.reset()
              setOpen({ dialog, transfer })
            }}
          />
        )}
      </PagedList>
      {open?.dialog === 'match' && (
        <MatchDialog transfer={open.transfer} onDone={finish} onClose={() => setOpen(undefined)} />
      )}
      {open?.dialog === 'reject' && (
        <Dialog title={`Từ chối giao dịch ${formatMoney(open.transfer.unmatched)}?`} onClose={() => setOpen(undefined)}>
          <CancelForm
            label="Lý do từ chối"
            placeholder="Ví dụ: đã ghi tay trước đó, chuyển nhầm tài khoản"
            submitLabel="Từ chối"
            cancel={{
              ...reject,
              mutate: (reason) => reject.mutate({ id: open.transfer.id, status: 'REJECTED', reason }),
            }}
            onClose={() => setOpen(undefined)}
          >
            Khoản này sẽ không được ghi vào phiếu nào. TutorHub không trả lại tiền; nếu cần trả, bạn tự chuyển cho phụ
            huynh.
          </CancelForm>
        </Dialog>
      )}
    </section>
  )
}

function WaitingTransfer({
  transfer,
  busy,
  onRecord,
  onOpen,
}: {
  transfer: BankTransfer
  busy: boolean
  onRecord: (input: Resolution) => void
  onOpen: (dialog: 'match' | 'reject') => void
}) {
  const { id, amount, unmatched, invoice, payments, maybeRecorded } = transfer
  const { invoice: now, badge, tone, record } = situationOf(transfer)
  return (
    <>
      <strong className="transfer-amount">{formatMoney(unmatched)}</strong>
      <div>
        <strong>
          {invoice ? (
            <>
              Phiếu <Link to={`/invoices/${invoice.id}`}>{invoice.code}</Link> của {invoice.studentName} {now}
            </>
          ) : (
            'Chưa biết khoản này đóng cho phiếu nào'
          )}
        </strong>{' '}
        <span className={`badge ${tone}`}>{badge}</span>
        <TransferOrigin transfer={transfer} />
        {payments.length > 0 && (
          <small className="muted">
            Giao dịch {formatMoney(amount)}, đã ghi{' '}
            {payments.map((part) => `${formatMoney(part.amount)} vào ${part.invoiceCode}`).join(', ')}
          </small>
        )}
        {maybeRecorded && (
          <small>
            Bạn đã ghi tay một lần chuyển khoản {formatMoney(amount)} cho phiếu này. Nếu là cùng một khoản, hãy từ chối
            giao dịch.
          </small>
        )}
        <div className="actions">
          {invoice && record && (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() =>
                onRecord({
                  id,
                  status: 'MATCHED',
                  invoiceId: invoice.id,
                  amount: Math.min(unmatched, invoice.remaining),
                })
              }
            >
              {record}
            </button>
          )}
          <button type="button" className={record ? 'btn btn-secondary' : 'btn'} onClick={() => onOpen('match')}>
            {invoice ? 'Chọn phiếu khác' : 'Chọn phiếu'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => onOpen('reject')}>
            Từ chối
          </button>
        </div>
      </div>
    </>
  )
}

/** Rejected transfers, which can be taken back. */
export function RejectedTransfers({ page, onPage, onDone }: ListProps) {
  const query = useQuery({ ...bankTransfers('REJECTED', page), placeholderData: keepPreviousData })
  const reopen = useResolveTransfer((transfer, input) => onDone(describeDecision(transfer, input)))
  return (
    <section className="card transfers">
      <ErrorAlert error={reopen.error} />
      <PagedList query={query} onPage={onPage} empty="Chưa từ chối giao dịch nào.">
        {(transfer) => (
          <>
            <strong className="transfer-amount">{formatMoney(transfer.unmatched)}</strong>
            <div>
              <strong>{transfer.rejectReason}</strong>
              <TransferOrigin transfer={transfer} />
              <small className="muted">
                {transfer.rejectedBy} từ chối {formatDateTime(transfer.rejectedAt!)}
              </small>
              <div className="actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={reopen.isPending}
                  onClick={() => reopen.mutate({ id: transfer.id, status: 'PENDING' })}
                >
                  Xử lý lại
                </button>
              </div>
            </div>
          </>
        )}
      </PagedList>
    </section>
  )
}

function TransferOrigin({ transfer: { occurredAt, content } }: { transfer: BankTransfer }) {
  return (
    <small className="muted">
      {formatDateTime(occurredAt)} · {content ? `nội dung “${content}”` : 'không có nội dung'}
    </small>
  )
}

function describeDecision(transfer: BankTransfer, input: Resolution): ReactNode {
  if (input.status === 'PENDING') return 'Đã đưa giao dịch trở lại mục Cần xử lý.'
  if (input.status === 'REJECTED') return `Đã từ chối giao dịch ${formatMoney(transfer.unmatched)}.`
  const part = transfer.payments.filter(({ invoiceId }) => invoiceId === input.invoiceId).at(-1)
  return (
    <>
      Đã ghi {formatMoney(input.amount)}
      {part && (
        <>
          {' '}
          vào phiếu {part.invoiceCode}. <Link to={`/receipts/${part.paymentId}`}>Mở biên lai</Link>
        </>
      )}
      {transfer.unmatched > 0 && `. Còn ${formatMoney(transfer.unmatched)} của giao dịch này chưa khớp phiếu.`}
    </>
  )
}
