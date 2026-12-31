import type { ReactNode } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Field } from '../../components/Field'
import { readForm } from '../../lib/form'

/** Cancelled invoices and payments stay in the books, so there must be a reason. */
export function CancelForm({
  children,
  placeholder,
  submitLabel,
  cancel,
  onClose,
}: {
  children: ReactNode
  placeholder: string
  submitLabel: string
  cancel: { mutate: (reason: string) => void; isPending: boolean; error: unknown }
  onClose: () => void
}) {
  return (
    <form onSubmit={(event) => cancel.mutate(readForm(event).reason)}>
      <p className="muted">{children}</p>
      <Field
        label="Lý do hủy"
        name="reason"
        required
        pattern=".*\S.*"
        maxLength={300}
        autoComplete="off"
        placeholder={placeholder}
      />
      <ErrorAlert error={cancel.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn btn-danger" disabled={cancel.isPending}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
