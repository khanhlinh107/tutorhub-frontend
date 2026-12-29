import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { SelectField } from '../components/Field'
import { QueryState } from '../components/QueryState'
import { useAuth } from '../features/auth/authContext'
import { CLASS_STATUS_LABELS, classApi, classDetails, type ClassStatus } from '../features/classes/api'
import { ClassFields } from '../features/classes/ClassFields'
import { SizeBadge } from '../features/classes/SizeBadge'
import { readForm } from '../lib/form'

export function ClassesPage() {
  const { me } = useAuth()
  const [closed, setClosed] = useState(false)
  const query = useQuery({
    queryKey: ['classes'],
    queryFn: classApi.list,
    select: (items) => items.filter((item) => (item.status === 'CLOSED') === closed),
  })
  const isOwner = me?.role === 'OWNER'
  return (
    <>
      <h1>Lớp học</h1>
      {isOwner && <CreateForm />}
      <section className="card">
        <h2>Danh sách lớp</h2>
        <div className="filters">
          <SelectField
            label="Hiển thị"
            value={closed ? 'closed' : 'open'}
            onChange={(event) => setClosed(event.target.value === 'closed')}
          >
            <option value="open">Lớp chưa đóng</option>
            <option value="closed">Lớp đã đóng</option>
          </SelectField>
        </div>
        <QueryState
          query={query}
          empty={
            closed ? 'Chưa có lớp nào đã đóng.' : isOwner ? 'Chưa có lớp nào.' : 'Bạn chưa được phân công lớp nào.'
          }
        >
          {(items) => (
            <ul className="list">
              {items.map((item) => (
                <li key={item.id}>
                  <div>
                    <Link to={`/classes/${item.id}`}>
                      <strong>{item.name}</strong>
                    </Link>
                    {item.status === 'DRAFT' && <span className="badge">{CLASS_STATUS_LABELS.DRAFT}</span>}
                    <small className="muted">
                      {item.subject}
                      {item.teachers.length > 0 && ` · ${item.teachers.map((teacher) => teacher.fullName).join(', ')}`}
                    </small>
                  </div>
                  <SizeBadge item={item} />
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </>
  )
}

function CreateForm() {
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: classApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['classes'] }),
  })
  return (
    <section className="card">
      <h2>Thêm lớp</h2>
      <form
        className="inline-form"
        onSubmit={(event) => {
          const form = event.currentTarget
          const { status, ...details } = readForm(event)
          create.mutate(
            { details: classDetails(details), status: status as ClassStatus },
            { onSuccess: () => form.reset() },
          )
        }}
      >
        <ClassFields />
        <SelectField label="Trạng thái" name="status" defaultValue="ACTIVE">
          <option value="ACTIVE">Mở lớp ngay</option>
          <option value="DRAFT">Lưu bản nháp</option>
        </SelectField>
        <button type="submit" className="btn" disabled={create.isPending}>
          {create.isPending ? 'Đang thêm…' : 'Thêm lớp'}
        </button>
      </form>
      <ErrorAlert error={create.error} />
    </section>
  )
}
