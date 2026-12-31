import { Link } from 'react-router-dom'
import { today } from '../../lib/form'
import type { Lesson } from '../schedule/api'
import { StatusBadge } from '../schedule/LessonDialog'

/** The state of a lesson in a list, and the way to its attendance once its day has come. */
export function AttendanceLink({ lesson }: { lesson: Lesson }) {
  const held = lesson.status === 'HELD'
  return (
    <>
      {lesson.status !== 'SCHEDULED' && <StatusBadge lesson={lesson} />}
      {lesson.status !== 'CANCELLED' && lesson.date <= today() && (
        <Link
          className={`btn ${held ? 'btn-secondary' : ''}`}
          to={`/attendance/${lesson.id}`}
          aria-label={`${held ? 'Xem điểm danh' : 'Điểm danh'} ${lesson.className} lúc ${lesson.startTime}`}
        >
          {held ? 'Xem' : 'Điểm danh'}
        </Link>
      )}
    </>
  )
}
