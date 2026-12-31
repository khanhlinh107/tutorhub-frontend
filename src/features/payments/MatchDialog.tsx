import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { QueryState } from '../../components/QueryState'
import { formatDateTime } from '../../lib/form'
import { formatMoney } from '../../lib/money'
import { useDebounced } from '../../lib/useDebounced'
import { RELATIONSHIP_LABELS } from '../students/api'
import { MAX_CHOICES, paymentApi, type BankTransfer, type InvoiceChoice, type Resolution } from './api'
import { useResolveTransfer } from './useResolveTransfer'

/** Chooses the invoice that a transfer pays. */
export function MatchDialog({
  transfer: { id, unmatched, occurredAt, content },
  onDone,
  onClose,
}: {
  transfer: BankTransfer
  onDone: (transfer: BankTransfer, input: Resolution) => void
  onClose: () => void
}) {
  const [text, setText] = useState('')
  const [chosenId, setChosenId] = useState('')
  const q = useDebounced(text.trim())
  const query = useQuery({
    queryKey: ['payments', 'choices', id, q],
    queryFn: () => paymentApi.choices(id, q || undefined),
    placeholderData: keepPreviousData,
  })
  const match = useResolveTransfer(onDone)
  // The choice may be gone after another search
  const chosen = query.data?.find(({ invoice }) => invoice.id === chosenId)?.invoice
  return (
    <Dialog title={`Khớp ${formatMoney(unmatched)} vào phiếu nào?`} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!chosen) return
          match.mutate({ id, status: 'MATCHED', invoiceId: chosen.id, amount: Math.min(unmatched, chosen.remaining) })
        }}
      >
        <p className="muted">
          Nhận {formatDateTime(occurredAt)}
          {content && ` · “${content}”`}
        </p>
        <Field
          label="Tìm theo mã phiếu, học sinh hoặc phụ huynh"
          type="search"
          maxLength={120}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <fieldset>
          <legend>{q ? 'Phiếu tìm được' : `Phiếu còn đúng ${formatMoney(unmatched)}`}</legend>
          <QueryState
            query={query}
            empty={
              q
                ? 'Không có phiếu còn nợ nào phù hợp.'
                : 'Không có phiếu nào còn đúng số tiền này. Hãy tìm theo tên hoặc mã phiếu.'
            }
          >
            {(choices) => (
              <>
                <div className="invoice-choices">
                  {choices.map((choice) => (
                    <Choice
                      key={choice.invoice.id}
                      choice={choice}
                      checked={choice.invoice.id === chosenId}
                      onChoose={setChosenId}
                    />
                  ))}
                </div>
                {choices.length === MAX_CHOICES && (
                  <small className="muted">Chỉ hiện {MAX_CHOICES} phiếu đầu tiên. Hãy gõ thêm để thu hẹp.</small>
                )}
              </>
            )}
          </QueryState>
        </fieldset>
        {chosen && chosen.remaining !== unmatched && (
          <p className="alert alert-warn" role="status">
            {unmatched < chosen.remaining
              ? `Phiếu này còn ${formatMoney(chosen.remaining)}. Khớp xong, phiếu vẫn còn nợ ${formatMoney(chosen.remaining - unmatched)}.`
              : `Phiếu này chỉ còn ${formatMoney(chosen.remaining)}. ${formatMoney(unmatched - chosen.remaining)} còn lại của giao dịch vẫn chờ xử lý.`}
          </p>
        )}
        <ErrorAlert error={match.error} />
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Bỏ qua
          </button>
          <button type="submit" className="btn" disabled={!chosen || match.isPending}>
            {match.isPending ? 'Đang ghi…' : 'Khớp vào phiếu này'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

function Choice({
  choice: { invoice, guardians },
  checked,
  onChoose,
}: {
  choice: InvoiceChoice
  checked: boolean
  onChoose: (id: string) => void
}) {
  const family = guardians.map(({ fullName, relationship }) =>
    relationship === 'OTHER' ? fullName : `${RELATIONSHIP_LABELS[relationship].toLowerCase()} ${fullName}`,
  )
  return (
    <label className="choice invoice-choice">
      <input type="radio" name="invoice" checked={checked} onChange={() => onChoose(invoice.id)} />
      <span>
        <strong>{invoice.studentName}</strong>
        <small className="muted">{[invoice.code, invoice.className, ...family].join(' · ')}</small>
      </span>
      <strong>{formatMoney(invoice.remaining)}</strong>
    </label>
  )
}
