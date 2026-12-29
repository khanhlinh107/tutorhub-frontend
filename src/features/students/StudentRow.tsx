import { Link } from 'react-router-dom'
import { formatDate } from '../../lib/form'
import type { Student } from './api'

export function StudentRow({ student }: { student: Student }) {
  return (
    <div>
      <Link to={`/students/${student.id}`}>
        <strong>{student.fullName}</strong>
      </Link>
      <small className="muted">
        {student.code}
        {student.dateOfBirth && ` · sinh ${formatDate(student.dateOfBirth)}`}
        {' · '}
        {student.classes.length > 0 ? student.classes.map((item) => item.name).join(', ') : 'chưa vào lớp nào'}
      </small>
    </div>
  )
}
