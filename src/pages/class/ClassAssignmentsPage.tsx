import { Link } from 'react-router-dom'
import { AssignmentList } from '../../features/assignments/AssignmentList'
import { useStudyClass } from '../../features/classes/useStudyClass'

export function ClassAssignmentsPage() {
  const item = useStudyClass()
  return (
    <>
      {item.status !== 'CLOSED' && (
        <p>
          <Link className="btn" to={`/assignments/new?class=${item.id}`}>
            Giao bài mới
          </Link>
        </p>
      )}
      <AssignmentList classId={item.id} />
    </>
  )
}
