import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { QueryState } from '../../components/QueryState'
import { today } from '../../lib/form'
import { scheduleApi } from '../schedule/api'
import { LessonRow } from '../schedule/LessonRow'
import { AttendanceLink } from './AttendanceLink'

export function TodayLessons() {
  const day = today()
  const query = useQuery({
    queryKey: ['sessions', 'day', day],
    queryFn: () => scheduleApi.lessons({ from: day, to: day }),
  })
  return (
    <section className="card">
      <div className="card-header">
        <h2>Lớp hôm nay</h2>
        <Link to="/schedule">Mở lịch tuần</Link>
      </div>
      <QueryState query={query} empty="Hôm nay không có buổi học nào.">
        {(lessons) => (
          <ul className="list">
            {lessons.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson}>
                <AttendanceLink lesson={lesson} />
              </LessonRow>
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  )
}
