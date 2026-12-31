import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { Field, MoneyField, SelectField } from '../../components/Field'
import { readForm } from '../../lib/form'
import { useRefreshTuition } from '../tuition/useRefreshTuition'
import { paymentApi, type Delivery } from './api'
import { describeResults } from './describe'

const DELIVERIES: Record<Delivery, string> = {
  ONCE: 'Gửi một lần',
  TWICE: 'Gửi lặp hai lần',
  LOST: 'Bị mất trên đường',
  WRONG_SIGNATURE: 'Giả mạo, sai chữ ký',
}

/** Makes up a transfer at the test gateway, to see what happens when a family pays. */
export function TestTransferDialog({
  invoice,
  onDone,
  onClose,
}: {
  /** What the family would transfer for this invoice. */
  invoice?: { amount: number; content: string }
  onDone: (message: string) => void
  onClose: () => void
}) {
  const [amount, setAmount] = useState<number | null>(invoice?.amount ?? null)
  const refresh = useRefreshTuition()
  const send = useMutation({
    mutationFn: paymentApi.testTransfer,
    onSuccess: async (results) => {
      await refresh()
      onDone(describeResults(results))
    },
  })
  return (
    <Dialog title="Tạo giao dịch thử" onClose={onClose}>
      <form
        onSubmit={(event) => {
          const { content, delivery } = readForm(event)
          send.mutate({ amount: amount!, content, delivery: delivery as Delivery })
        }}
      >
        <p className="muted">
          Cổng mẫu báo giao dịch này về như một ngân hàng thật. Không có tiền thật, nhưng phiếu khớp được sẽ chuyển sang
          đã đóng.
        </p>
        <MoneyField label="Số tiền (đồng)" required value={amount} onChange={setAmount} />
        <Field
          label="Nội dung chuyển khoản"
          name="content"
          maxLength={200}
          autoComplete="off"
          defaultValue={invoice?.content}
          placeholder="Ví dụ: HP01270002"
          hint="Có mã phiếu thì hệ thống tự tìm được phiếu."
        />
        <SelectField label="Thông báo của ngân hàng" name="delivery" defaultValue="ONCE">
          {Object.entries(DELIVERIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <ErrorAlert error={send.error} />
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Bỏ qua
          </button>
          <button type="submit" className="btn" disabled={!amount || send.isPending}>
            {send.isPending ? 'Đang gửi…' : 'Gửi giao dịch thử'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
