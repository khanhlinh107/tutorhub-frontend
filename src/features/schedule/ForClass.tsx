import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { SelectField } from '../../components/Field'
import { QueryState } from '../../components/QueryState'
import { classApi } from '../classes/api'

/** Asks for the class first when a form is opened outside a class. */
export function ForClass({ children }: { children: (classId: string) => ReactNode }) {
  const [picked, setPicked] = useState('')
  const classes = useQuery({
    queryKey: ['classes'],
    queryFn: classApi.list,
    select: (items) => items.filter((item) => item.status !== 'CLOSED'),
  })
  return (
    <QueryState query={classes} empty="Chưa có lớp nào đang mở. Hãy thêm lớp trước.">
      {(items) => {
        const classId = items.length === 1 ? items[0].id : picked
        return (
          <>
            <div className="dialog-pick">
              <SelectField label="Lớp" value={classId} onChange={(event) => setPicked(event.target.value)}>
                <option value="" disabled>
                  Chọn lớp
                </option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </SelectField>
            </div>
            {classId && <div key={classId}>{children(classId)}</div>}
          </>
        )
      }}
    </QueryState>
  )
}
