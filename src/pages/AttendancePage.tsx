import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '../components/PageHeader'
import { QueryState } from '../components/QueryState'
import { AttendanceLink } from '../features/attendance/AttendanceLink'
import { TodayLessons } from '../features/attendance/TodayLessons'
import { scheduleApi, type Lesson } from '../features/schedule/api'
import { LessonRow } from '../features/schedule/LessonRow'
import { addDays, formatDayMonth, formatLongDay, weekdayOf } from '../lib/dates'
import { today } from '../lib/form'

const DAYS_BACK = 30

/** Picks the lesson to mark. Lessons that were forgotten come before those that are done. */
export function AttendancePage() {
  const yesterday = addDays(today(), -1)
  const query = useQuery({
    queryKey: ['sessions', 'recent', yesterday],
    queryFn: () => scheduleApi.lessons({ from: addDays(yesterday, 1 - DAYS_BACK), to: yesterday }),
    select: (lessons) => lessons.filter((lesson) => lesson.status !== 'CANCELLED').toReversed(),
  })
  const list = (lessons: Lesson[], empty: string) =>
    lessons.length === 0 ? (
      <p className="muted">{empty}</p>
    ) : (
      <ul className="list">
        {lessons.map((lesson) => (
          <LessonRow
            key={lesson.id}
            lesson={lesson}
            day={`${weekdayOf(lesson.date).label} ${formatDayMonth(lesson.date)}`}
          >
            <AttendanceLink lesson={lesson} />
          </LessonRow>
        ))}
      </ul>
    )
  return (
    <>
      <PageHeader title="Điểm danh" note={formatLongDay(today())} />
      <TodayLessons />
      <section className="card">
        <h2>{DAYS_BACK} ngày trước</h2>
        <QueryState query={query} empty="Chưa có buổi học nào trong 30 ngày qua.">
          {(lessons) => (
            <>
              <h3>Chưa điểm danh</h3>
              {list(
                lessons.filter((lesson) => lesson.status === 'SCHEDULED'),
                'Mọi buổi đều đã được điểm danh.',
              )}
              <h3>Đã điểm danh</h3>
              {list(
                lessons.filter((lesson) => lesson.status === 'HELD'),
                'Chưa có buổi nào được điểm danh.',
              )}
            </>
          )}
        </QueryState>
      </section>
    </>
  )
}
