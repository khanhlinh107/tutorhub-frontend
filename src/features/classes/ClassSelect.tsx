import { useQuery } from '@tanstack/react-query'
import { SelectField } from '../../components/Field'
import { QueryState } from '../../components/QueryState'
import { classApi } from './api'

const classes = { queryKey: ['classes'], queryFn: classApi.list }

/** Narrows a list down to one class. */
export function ClassFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const query = useQuery(classes)
  return (
    <SelectField label="Lớp" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">Tất cả lớp</option>
      {query.data?.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </SelectField>
  )
}

/** The class that something new is for, sent as `classId`. Closed classes get nothing new. */
export function ClassField({ preferred }: { preferred?: string }) {
  const query = useQuery({ ...classes, select: (items) => items.filter((item) => item.status !== 'CLOSED') })
  return (
    <QueryState query={query} empty="Chưa có lớp nào đang mở. Hãy thêm hoặc mở lại một lớp trước.">
      {(items) => (
        <SelectField
          label="Lớp"
          name="classId"
          required
          defaultValue={items.length === 1 ? items[0].id : items.some(({ id }) => id === preferred) ? preferred : ''}
        >
          <option value="" disabled>
            Chọn lớp
          </option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
      )}
    </QueryState>
  )
}
