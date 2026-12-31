import type { ReactNode } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Field } from '../../components/Field'
import { readForm } from '../../lib/form'

/** What is cancelled or rejected stays in the books, so there must be a reason. */
export function CancelForm({
  children,
  label = 'Lý do hủy',
  placeholder,
  submitLabel,
  cancel,
  onClose,
}: {
  children: ReactNode
  label?: string
  placeholder: string
  submitLabel: string
  cancel: { mutate: (reason: string) => void; isPending: boolean; error: unknown }
  onClose: () => void
}) {
  return (
    <form onSubmit={(event) => cancel.mutate(readForm(event).reason)}>
      <p className="muted">{children}</p>
      <Field
        label={label}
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
