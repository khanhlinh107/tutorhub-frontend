import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert, SuccessAlert } from '../../components/Alert'
import { Field } from '../../components/Field'
import { QueryState } from '../../components/QueryState'
import { today } from '../../lib/form'
import { useDebounced } from '../../lib/useDebounced'
import { studentApi } from '../students/api'
import { classApi, freePlaces, type StudyClass } from './api'
import { useRefreshClass } from './useRefreshClass'

export function EnrollForm({ item, enrolledIds }: { item: StudyClass; enrolledIds: string[] }) {
  const [text, setText] = useState('')
  const [startDate, setStartDate] = useState(today)
  const q = useDebounced(text.trim())
  const query = useQuery({
    queryKey: ['students', 'pick', q],
    queryFn: () => studentApi.search({ q, status: 'ACTIVE', page: 0, size: 10 }),
    enabled: q !== '',
    select: (page) => page.items,
  })
  const enroll = useMutation({
    mutationFn: ({ studentId }: { studentId: string; name: string }) =>
      classApi.enroll({ id: item.id, studentId, startDate }),
    onSuccess: useRefreshClass(item.id),
  })
  const full = freePlaces(item) === 0

  return (
    <section className="card">
      <h2>Ghi danh</h2>
      <form className="inline-form" onSubmit={(event) => event.preventDefault()}>
        <Field
          label="Tìm học sinh"
          type="search"
          value={text}
          placeholder="Tên hoặc mã học sinh"
          onChange={(event) => setText(event.target.value)}
        />
        <Field
          label="Ngày vào học"
          type="date"
          required
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
        />
      </form>
      {q === '' ? (
        <p className="muted">
          Nhập tên để tìm. Học sinh chưa có hồ sơ? <Link to="/students">Thêm học sinh</Link>
        </p>
      ) : (
        <QueryState query={query} empty="Không tìm thấy học sinh nào phù hợp.">
          {(items) => (
            <ul className="list">
              {items.map((student) => {
                const enrolled = enrolledIds.includes(student.id)
                return (
                  <li key={student.id}>
                    <div>
                      <strong>{student.fullName}</strong>
                      <small className="muted">{student.code}</small>
                    </div>
                    {enrolled ? (
                      <span className="muted">Đang học lớp này</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={full || enroll.isPending || startDate === ''}
                        onClick={() => enroll.mutate({ studentId: student.id, name: student.fullName })}
                        aria-label={`Ghi danh ${student.fullName}`}
                      >
                        {full ? 'Lớp đã đầy' : 'Ghi danh'}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </QueryState>
      )}
      <ErrorAlert error={enroll.error} />
      {enroll.isSuccess && <SuccessAlert>Đã ghi danh {enroll.variables.name}.</SuccessAlert>}
    </section>
  )
}
