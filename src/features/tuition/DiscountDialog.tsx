import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { formatMoney } from '../../lib/money'
import { classApi, type Discount, type Enrollment } from '../classes/api'
import { currentFees, type CurrentFee } from './api'
import { discountText, feeText } from './describe'
import { PriceField } from './PriceField'
import { useRefreshTuition } from './useRefreshTuition'

const TYPES: { value: Discount['type']; label: string }[] = [
  { value: 'NONE', label: 'Không giảm' },
  { value: 'PERCENT', label: 'Theo phần trăm' },
  { value: 'AMOUNT', label: 'Số tiền cố định mỗi tháng' },
]

/** Only for the example; an invoice counts the real lessons. */
const EXAMPLE_LESSONS = 8

export function DiscountDialog({
  classId,
  item,
  onDone,
  onClose,
}: {
  classId: string
  item: Enrollment
  onDone: () => void
  onClose: () => void
}) {
  const [{ type, value }, setDiscount] = useState<{ type: Discount['type']; value: number | null }>(
    item.discount?.type === 'NONE' || !item.discount ? { type: 'NONE', value: null } : item.discount,
  )
  const refresh = useRefreshTuition()
  const save = useMutation({
    mutationFn: classApi.setDiscount,
    onSuccess: async () => {
      await refresh()
      onDone()
    },
  })
  const fee = useQuery(currentFees).data?.find((price) => price.classId === classId)
  const setValue = (next: number | null) => setDiscount({ type, value: next })
  return (
    <Dialog title={`Giảm học phí cho ${item.studentName}`} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate({ id: classId, enrollmentId: item.id, type, value: type === 'NONE' ? undefined : value! })
        }}
      >
        <fieldset>
          <legend>Cách giảm</legend>
          {TYPES.map((option) => (
            <label key={option.value} className="choice">
              <input
                type="radio"
                name="type"
                checked={type === option.value}
                onChange={() => setDiscount({ type: option.value, value: null })}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
        {type === 'PERCENT' && (
          <Field
            label="Mức giảm (%)"
            type="number"
            required
            min={1}
            max={100}
            value={value ?? ''}
            onChange={(event) => setValue(event.target.value === '' ? null : Number(event.target.value))}
          />
        )}
        {type === 'AMOUNT' && (
          <PriceField label="Mức giảm (đồng)" required value={value} onChange={setValue} />
        )}
        {fee && type !== 'NONE' && value !== null && value > 0 && <Example fee={fee} discount={{ type, value }} />}
        <p className="muted">Áp dụng cho mọi phiếu lập từ bây giờ. Phiếu đã phát hành không đổi.</p>
        <ErrorAlert error={save.error} />
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Bỏ qua
          </button>
          <button type="submit" className="btn" disabled={save.isPending}>
            {save.isPending ? 'Đang lưu…' : 'Lưu mức giảm'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

function Example({ fee, discount }: { fee: CurrentFee; discount: Discount }) {
  const tuition = fee.feeType === 'MONTHLY' ? fee.unitPrice : fee.unitPrice * EXAMPLE_LESSONS
  const off =
    discount.type === 'PERCENT'
      ? Math.round((tuition * discount.value) / 100 / 1000) * 1000
      : Math.min(discount.value, tuition)
  return (
    <dl className="lines lines-box" aria-label="Ví dụ">
      <div>
        <dt>{fee.feeType === 'MONTHLY' ? 'Học đủ tháng' : `Ví dụ ${EXAMPLE_LESSONS} buổi`} ({feeText(fee)})</dt>
        <dd>{formatMoney(tuition)}</dd>
      </div>
      <div>
        <dt>{discountText(discount)}</dt>
        <dd>−{formatMoney(off)}</dd>
      </div>
      <div>
        <dt>Phải đóng</dt>
        <dd>
          <strong>{formatMoney(tuition - off)}</strong>
        </dd>
      </div>
    </dl>
  )
}
