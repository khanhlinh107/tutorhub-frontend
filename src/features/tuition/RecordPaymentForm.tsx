import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Field, MoneyField } from '../../components/Field'
import { getErrorCode } from '../../lib/api/client'
import { readForm, today } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { tuitionApi, type InvoiceDetail, type PaymentMethod, type Receipt } from './api'
import { METHOD_LABELS } from './describe'
import { useRefreshTuition } from './useRefreshTuition'

export function RecordPaymentForm({
  invoice: { id, code, studentName, month, remaining },
  onDone,
  onClose,
}: {
  invoice: InvoiceDetail
  onDone: (receipt: Receipt) => void
  onClose: () => void
}) {
  const [amount, setAmount] = useState<number | null>(remaining)
  const refresh = useRefreshTuition()
  const record = useMutation({
    mutationFn: tuitionApi.recordPayment,
    onSuccess: async (receipt) => {
      await refresh()
      onDone(receipt)
    },
    onError: (error) => {
      if (getErrorCode(error) === 'REMAINING_CHANGED') void refresh()
    },
  })
  const rest = remaining - (amount ?? 0)
  return (
    <form
      onSubmit={(event) => {
        const { method, paidOn, note } = readForm(event)
        record.mutate({
          invoiceId: id,
          method: method as PaymentMethod,
          amount: amount!,
          paidOn,
          note: note || undefined,
          expectedRemaining: remaining,
        })
      }}
    >
      <p className="muted">
        {code} · {studentName} · còn {formatMoney(remaining)}
      </p>
      <fieldset className="choices">
        <legend>Hình thức</legend>
        {Object.entries(METHOD_LABELS).map(([value, label]) => (
          <label key={value} className="choice">
            <input type="radio" name="method" value={value} defaultChecked={value === 'CASH'} />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="field-row">
        <MoneyField label="Số tiền (đồng)" required value={amount} onChange={setAmount} />
        <Field
          label="Ngày thu"
          name="paidOn"
          type="date"
          required
          min={`${month}-01`}
          max={today()}
          defaultValue={today()}
        />
      </div>
      <Field label="Ghi chú (không bắt buộc)" name="note" maxLength={300} autoComplete="off" />
      <p className={`alert ${rest < 0 ? 'alert-error' : 'alert-ok'}`} role="status">
        {rest < 0
          ? `Số tiền lớn hơn số còn nợ ${formatMoney(remaining)}.`
          : rest === 0
            ? 'Thu số tiền này thì phiếu đủ tiền và chuyển sang Đã đóng.'
            : `Sau khi thu, phiếu còn nợ ${formatMoney(rest)}.`}
      </p>
      <ErrorAlert error={record.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn" disabled={record.isPending || !amount || rest < 0}>
          {record.isPending ? 'Đang ghi…' : `Ghi thu ${formatMoney(amount ?? 0)}`}
        </button>
      </div>
    </form>
  )
}
