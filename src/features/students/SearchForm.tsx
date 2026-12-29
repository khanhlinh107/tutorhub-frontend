import { Field, SelectField } from '../../components/Field'
import type { ProfileStatus } from './api'

/** Search box and status filter shared by the student and guardian lists. */
export function SearchForm({
  label,
  text,
  status,
  onChange,
}: {
  label: string
  text: string
  status: ProfileStatus
  onChange: (next: { text: string; status: ProfileStatus }) => void
}) {
  return (
    <form role="search" className="inline-form filters" onSubmit={(event) => event.preventDefault()}>
      <Field
        label={label}
        type="search"
        maxLength={120}
        value={text}
        onChange={(event) => onChange({ text: event.target.value, status })}
      />
      <SelectField
        label="Trạng thái"
        value={status}
        onChange={(event) => onChange({ text, status: event.target.value as ProfileStatus })}
      >
        <option value="ACTIVE">Đang dùng</option>
        <option value="ARCHIVED">Đã lưu trữ</option>
      </SelectField>
    </form>
  )
}
