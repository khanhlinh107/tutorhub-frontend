import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { PagedList } from '../components/PagedList'
import { guardianApi, guardianProfile, type Guardian } from '../features/students/api'
import { GuardianSummary } from '../features/students/GuardianSummary'
import { GuardianFields } from '../features/students/profileFields'
import { SearchForm } from '../features/students/SearchForm'
import { useSearch } from '../features/students/useSearch'
import { readForm } from '../lib/form'

export function GuardiansPage() {
  const { query, setPage, ...search } = useSearch('guardians', guardianApi.search)
  return (
    <>
      <h1>Phụ huynh</h1>
      <section className="card">
        <p className="muted">Để thêm phụ huynh, hãy mở hồ sơ của học sinh.</p>
        <SearchForm label="Tìm theo tên, email hoặc số điện thoại" {...search} />
        <PagedList
          query={query}
          onPage={setPage}
          empty={search.text ? 'Không tìm thấy phụ huynh nào phù hợp.' : 'Chưa có phụ huynh nào.'}
        >
          {(guardian) => <GuardianRow guardian={guardian} />}
        </PagedList>
      </section>
    </>
  )
}

function GuardianRow({ guardian }: { guardian: Guardian }) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const update = useMutation({
    mutationFn: guardianApi.update,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['guardians'] })
      setEditing(false)
    },
  })
  const archived = guardian.status === 'ARCHIVED'

  if (editing) {
    return (
      <form
        className="inline-form"
        onSubmit={(event) => update.mutate({ id: guardian.id, profile: guardianProfile(readForm(event)) })}
      >
        <GuardianFields guardian={guardian} />
        <button type="submit" className="btn" disabled={update.isPending}>
          Lưu
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
          Bỏ qua
        </button>
        <ErrorAlert error={update.error} />
      </form>
    )
  }
  return (
    <>
      <div>
        <GuardianSummary guardian={guardian} />
        <small className="muted">
          {guardian.students.length === 0
            ? 'Chưa liên kết với học sinh nào'
            : guardian.students.map((student, index) => (
                <Fragment key={student.id}>
                  {index === 0 ? 'Phụ huynh của ' : ', '}
                  <Link to={`/students/${student.id}`}>{student.fullName}</Link>
                </Fragment>
              ))}
        </small>
        <ErrorAlert error={update.error} />
      </div>
      <div className="actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            update.reset()
            setEditing(true)
          }}
          aria-label={`Sửa ${guardian.fullName}`}
        >
          Sửa
        </button>
        {guardian.students.length === 0 && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={update.isPending}
            onClick={() => update.mutate({ id: guardian.id, status: archived ? 'ACTIVE' : 'ARCHIVED' })}
            aria-label={`${archived ? 'Khôi phục' : 'Lưu trữ'} ${guardian.fullName}`}
          >
            {archived ? 'Khôi phục' : 'Lưu trữ'}
          </button>
        )}
      </div>
    </>
  )
}
