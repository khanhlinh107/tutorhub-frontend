import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { SuccessAlert } from '../components/Alert'
import { PageHeader } from '../components/PageHeader'
import { AssignmentList } from '../features/assignments/AssignmentList'

export function AssignmentsPage() {
  const classId = useSearchParams()[0].get('class')
  const message = (useLocation().state as { message?: string } | null)?.message
  return (
    <>
      <PageHeader title="Bài tập">
        <Link className="btn" to={`/assignments/new${classId ? `?class=${classId}` : ''}`}>
          Giao bài mới
        </Link>
      </PageHeader>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      <AssignmentList />
    </>
  )
}
