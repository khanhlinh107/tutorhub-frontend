import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
}

export function Field({ label, hint, ...input }: FieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <small id={`${id}-hint`} className="muted">
          {hint}
        </small>
      )}
    </div>
  )
}

const MAX_AMOUNT_DIGITS = 9

/** An amount in VND that shows its thousands while it is typed. */
export function MoneyField({
  value,
  onChange,
  ...field
}: Omit<FieldProps, 'value' | 'onChange'> & { value: number | null; onChange: (value: number | null) => void }) {
  return (
    <Field
      inputMode="numeric"
      autoComplete="off"
      {...field}
      value={value === null ? '' : value.toLocaleString('vi-VN')}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS)
        onChange(digits === '' ? null : Number(digits))
      }}
    />
  )
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hint?: string
}

export function TextAreaField({ label, hint, ...textarea }: TextAreaFieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...textarea} />
      {hint && (
        <small id={`${id}-hint`} className="muted">
          {hint}
        </small>
      )}
    </div>
  )
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  children: ReactNode
}

export function SelectField({ label, children, ...select }: SelectFieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...select}>
        {children}
      </select>
    </div>
  )
}

export function PasswordField({ label = 'Mật khẩu', isNew = false }: { label?: string; isNew?: boolean }) {
  return (
    <Field
      label={label}
      name="password"
      type="password"
      required
      autoComplete={isNew ? 'new-password' : 'current-password'}
      {...(isNew && { minLength: 8, maxLength: 72, hint: 'Ít nhất 8 ký tự.' })}
    />
  )
}
