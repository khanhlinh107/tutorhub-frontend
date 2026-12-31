import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { Dialog } from '../components/Dialog'
import { Field } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { useAuth } from '../features/auth/authContext'
import { paymentGateway } from '../features/payments/api'
import { TestTransferDialog } from '../features/payments/TestTransferDialog'
import { tuitionApi, type InvoiceDetail } from '../features/tuition/api'
import { CalculationCard } from '../features/tuition/CalculationCard'
import { CancelForm } from '../features/tuition/CancelForm'
import { PayCard } from '../features/tuition/PayCard'
import { PaymentsCard } from '../features/tuition/PaymentsCard'
import { RecordPaymentForm } from '../features/tuition/RecordPaymentForm'
import { useRefreshTuition } from '../features/tuition/useRefreshTuition'
import { monthNumber } from '../lib/dates'
import { formatDate, readForm, today } from '../lib/form'
import { formatMoney } from '../lib/money'

export function InvoicePage() {
  const { id = '' } = useParams()
  const back = (useLocation().state as { back?: string } | null)?.back
  const query = useQuery({ queryKey: ['invoices', 'one', id], queryFn: () => tuitionApi.invoice(id) })
  return (
    <>
      <p className="no-print">
        <Link to={back ?? '/invoices'}>← {back ? 'Quay lại' : 'Phiếu học phí'}</Link>
      </p>
      <Loaded query={query}>{(invoice) => <Content key={invoice.id} invoice={invoice} />}</Loaded>
    </>
  )
}

function Content({ invoice }: { invoice: InvoiceDetail }) {
  const { me } = useAuth()
  const [open, setOpen] = useState<'pay' | 'try' | 'dueDate' | 'cancel'>()
  const [message, setMessage] = useState<ReactNode>()
  const gateway = useQuery(paymentGateway).data?.provider
  const close = () => setOpen(undefined)
  const show = (next: typeof open) => {
    setMessage(undefined)
    setOpen(next)
  }
  const done = (text: ReactNode) => {
    setMessage(text)
    close()
  }
  const issued = invoice.state !== 'DRAFT' && invoice.state !== 'CANCELLED'
  return (
    <>
      <strong className="print-only">{me?.organization?.name}</strong>
      <PageHeader
        title={`Phiếu ${invoice.code}`}
        note={[
          `${invoice.studentName} (${invoice.studentCode})`,
          invoice.className,
          `kỳ ${monthNumber(invoice.month)}`,
          invoice.issuedAt && `phát hành ${formatDate(invoice.issuedAt)}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
          In phiếu
        </button>
        {issued && (
          <button type="button" className="btn btn-danger" onClick={() => show('cancel')}>
            Hủy phiếu
          </button>
        )}
      </PageHeader>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      {invoice.state === 'DRAFT' && (
        <WarningAlert>
          Đây là bản nháp, số tiền được tính lại khi phát hành.{' '}
          <Link to={`/invoices/new?month=${invoice.month}&class=${invoice.classId}`}>Mở trang phát hành</Link>
        </WarningAlert>
      )}
      {invoice.state === 'CANCELLED' && (
        <WarningAlert>
          {invoice.cancelledBy} đã hủy phiếu này ngày {formatDate(invoice.cancelledAt!)}. Lý do: {invoice.cancelReason}
        </WarningAlert>
      )}
      <div className="invoice">
        <div>
          <CalculationCard invoice={invoice} />
          {issued && <PaymentsCard invoice={invoice} onDone={setMessage} />}
        </div>
        {issued && (
          <PayCard
            invoice={invoice}
            onRecord={() => show('pay')}
            onTryTransfer={gateway === 'SANDBOX' ? () => show('try') : undefined}
            onChangeDueDate={() => show('dueDate')}
          />
        )}
      </div>
      {open === 'pay' && (
        <Dialog title="Ghi thu tiền" onClose={close}>
          <RecordPaymentForm
            invoice={invoice}
            onDone={({ id, receiptNo, amount }) =>
              done(
                <>
                  Đã ghi thu {formatMoney(amount)}. <Link to={`/receipts/${id}`}>Mở biên lai {receiptNo}</Link>
                </>,
              )
            }
            onClose={close}
          />
        </Dialog>
      )}
      {open === 'try' && invoice.transfer && (
        <TestTransferDialog invoice={invoice.transfer} onDone={done} onClose={close} />
      )}
      {open === 'dueDate' && (
        <Dialog title="Đổi hạn đóng" onClose={close}>
          <DueDateForm invoice={invoice} onDone={done} onClose={close} />
        </Dialog>
      )}
      {open === 'cancel' && (
        <Dialog title={`Hủy phiếu ${invoice.code}?`} onClose={close}>
          <CancelInvoice invoice={invoice} onDone={done} onClose={close} />
        </Dialog>
      )}
    </>
  )
}

interface FormProps {
  invoice: InvoiceDetail
  onDone: (message: string) => void
  onClose: () => void
}

function DueDateForm({ invoice, onDone, onClose }: FormProps) {
  const refresh = useRefreshTuition()
  const change = useMutation({
    mutationFn: tuitionApi.changeDueDate,
    onSuccess: async (_, { dueDate }) => {
      await refresh()
      onDone(`Đã đổi hạn đóng sang ${formatDate(dueDate)}.`)
    },
  })
  return (
    <form onSubmit={(event) => change.mutate({ id: invoice.id, dueDate: readForm(event).dueDate })}>
      <Field label="Hạn đóng mới" name="dueDate" type="date" required min={today()} defaultValue={invoice.dueDate} />
      <ErrorAlert error={change.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn" disabled={change.isPending}>
          {change.isPending ? 'Đang lưu…' : 'Lưu hạn đóng'}
        </button>
      </div>
    </form>
  )
}

function CancelInvoice({ invoice, onDone, onClose }: FormProps) {
  const refresh = useRefreshTuition()
  const cancel = useMutation({
    mutationFn: (reason: string) => tuitionApi.cancelInvoice({ id: invoice.id, reason }),
    onSuccess: async () => {
      await refresh()
      onDone(`Đã hủy phiếu ${invoice.code}.`)
    },
  })
  if (invoice.paid > 0) {
    return (
      <>
        <p>
          Phiếu này đã thu {formatMoney(invoice.paid)}. Hãy hủy các khoản thu trong phần Các lần thu trước, rồi hủy
          phiếu.
        </p>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Đã hiểu
          </button>
        </div>
      </>
    )
  }
  return (
    <CancelForm placeholder="Ví dụ: ghi danh nhầm lớp" submitLabel="Hủy phiếu" cancel={cancel} onClose={onClose}>
      Phiếu đã phát hành không sửa được số tiền. Hủy xong, bạn có thể lập lại phiếu cho kỳ này.
    </CancelForm>
  )
}
