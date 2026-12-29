import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert, SuccessAlert } from '../components/Alert'
import { PagedList } from '../components/PagedList'
import { useAuth } from '../features/auth/authContext'
import { studentApi, studentProfile } from '../features/students/api'
import { StudentFields } from '../features/students/profileFields'
import { SearchForm } from '../features/students/SearchForm'
import { StudentRow } from '../features/students/StudentRow'
import { useSearch } from '../features/students/useSearch'
import { readForm } from '../lib/form'

export function StudentsPage() {
  const { me } = useAuth()
  const { query, setPage, ...search } = useSearch('students', studentApi.search)
  return (
    <>
      <h1>Học sinh</h1>
      {me?.role === 'OWNER' && <CreateForm />}
      <section className="card">
        <h2>Danh sách học sinh</h2>
        <SearchForm label="Tìm theo tên hoặc mã" {...search} />
        <PagedList
          query={query}
          onPage={setPage}
          empty={search.text ? 'Không tìm thấy học sinh nào phù hợp.' : 'Chưa có học sinh nào.'}
        >
          {(student) => <StudentRow student={student} />}
        </PagedList>
      </section>
    </>
  )
}

function CreateForm() {
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: studentApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students'] }),
  })
  return (
    <section className="card">
      <h2>Thêm học sinh</h2>
      <form
        className="inline-form"
        onSubmit={(event) => {
          const form = event.currentTarget
          create.mutate(studentProfile(readForm(event)), { onSuccess: () => form.reset() })
        }}
      >
        <StudentFields />
        <button type="submit" className="btn" disabled={create.isPending}>
          {create.isPending ? 'Đang thêm…' : 'Thêm học sinh'}
        </button>
        <Link to="/students/import" className="btn btn-secondary">
          Nhập từ Excel
        </Link>
      </form>
      <ErrorAlert error={create.error} />
      {create.isSuccess && (
        <SuccessAlert>
          Đã thêm {create.data.fullName} ({create.data.code}).{' '}
          <Link to={`/students/${create.data.id}`}>Mở hồ sơ để thêm phụ huynh</Link>
        </SuccessAlert>
      )}
    </section>
  )
}
