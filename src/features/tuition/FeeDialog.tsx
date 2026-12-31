import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { SelectField } from '../../components/Field'
import { Loaded } from '../../components/QueryState'
import { addMonths, formatMonth, monthNumber, monthsBack } from '../../lib/dates'
import { readForm, thisMonth } from '../../lib/form'
import { classFees, tuitionApi, type ClassFees, type ExcusedAbsenceRule, type FeeType } from './api'
import { FEE_TYPE_LABELS, feeText } from './describe'
import { PriceField } from './PriceField'
import { useRefreshTuition } from './useRefreshTuition'

/** The server accepts a price that starts at most a year from now, in either direction. */
const YEAR = 12

const PRICE_HINTS: Record<FeeType, string> = {
  MONTHLY: 'Học đủ thì đóng đúng giá này, dù tháng có 8 hay 9 buổi.',
  PER_SESSION: 'Nhân với số buổi phải trả tiền trong tháng.',
}

const RULES: { value: ExcusedAbsenceRule; label: string }[] = [
  { value: 'DEDUCT', label: 'Không tính tiền buổi đó' },
  { value: 'CHARGE', label: 'Vẫn tính tiền' },
]

interface Props {
  classId: string
  /** The month that needs a price; this month when missing. */
  month?: string
  onDone: (message: string) => void
  onClose: () => void
}

export function FeeDialog({ className, ...props }: Props & { className: string }) {
  const query = useQuery(classFees(props.classId))
  return (
    <Dialog title={`Học phí lớp ${className}`} onClose={props.onClose}>
      <Loaded query={query}>{(fees) => <FeeForm fees={fees} {...props} />}</Loaded>
    </Dialog>
  )
}

function FeeForm({ fees: { current, policies, openFrom }, classId, month = thisMonth(), onDone, onClose }: Props & { fees: ClassFees }) {
  const [feeType, setFeeType] = useState<FeeType>(current?.feeType ?? 'MONTHLY')
  const [unitPrice, setUnitPrice] = useState(current?.unitPrice ?? null)
  const refresh = useRefreshTuition()
  const save = useMutation({
    mutationFn: tuitionApi.setFee,
    onSuccess: async (_, { from, ...fee }) => {
      await refresh()
      onDone(`Đã lưu học phí ${feeText(fee)}, áp dụng từ tháng ${monthNumber(from)}.`)
    },
  })
  const last = addMonths(thisMonth(), YEAR)
  const months = monthsBack(last, 2 * YEAR + 1).filter((value) => openFrom === null || value >= openFrom)
  return (
    <form
      onSubmit={(event) => {
        const { from, excusedAbsenceRule } = readForm(event)
        save.mutate({
          classId,
          from,
          feeType,
          unitPrice: unitPrice!,
          excusedAbsenceRule: excusedAbsenceRule as ExcusedAbsenceRule,
        })
      }}
    >
      <div className="field-row">
        <SelectField
          label="Cách tính"
          value={feeType}
          onChange={(event) => setFeeType(event.target.value as FeeType)}
        >
          {Object.entries(FEE_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <PriceField
          label={feeType === 'MONTHLY' ? 'Giá một tháng (đồng)' : 'Giá một buổi (đồng)'}
          required
          value={unitPrice}
          onChange={setUnitPrice}
        />
      </div>
      <small className="muted">{PRICE_HINTS[feeType]}</small>
      <SelectField label="Áp dụng từ" name="from" defaultValue={openFrom && openFrom > month ? openFrom : month}>
        {months.toReversed().map((value) => (
          <option key={value} value={value}>
            {formatMonth(value)}
          </option>
        ))}
      </SelectField>
      <fieldset>
        <legend>Học sinh vắng có phép mà không học bù</legend>
        {RULES.map(({ value, label }) => (
          <label key={value} className="choice">
            <input
              type="radio"
              name="excusedAbsenceRule"
              value={value}
              defaultChecked={value === (current?.excusedAbsenceRule ?? 'DEDUCT')}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {policies.length > 0 && (
        <dl className="lines lines-box" aria-label="Các mức học phí">
          {policies.map((policy) => (
            <div key={policy.from}>
              <dt>
                Từ tháng {monthNumber(policy.from)}
                {policy.from > thisMonth() && ' (sắp áp dụng)'}
              </dt>
              <dd>{feeText(policy)}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="muted">Giá mới chỉ áp dụng cho tháng chưa phát hành phiếu. Phiếu đã phát hành giữ nguyên giá cũ.</p>
      <ErrorAlert error={save.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn" disabled={save.isPending}>
          {save.isPending ? 'Đang lưu…' : 'Lưu học phí'}
        </button>
      </div>
    </form>
  )
}
