import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { PageHeader } from '../../components/PageHeader'
import { Loaded } from '../../components/QueryState'
import { Stats } from '../../components/Stats'
import { studentAttendance, studentLessons, type StudentLesson } from '../../features/portal/api'
import { attendanceText, lessonNote } from '../../features/portal/describe'
import { useMyStudent } from '../../features/portal/useMyStudent'
import { timeOf } from '../../features/schedule/describe'
import { hueOf } from '../../features/schedule/hue'
import { WeekButtons } from '../../features/schedule/WeekButtons'
import { addDays, formatDayMonth, isDay, WEEKDAYS, weekStart } from '../../lib/dates'
import { formatDate, thisMonth, today } from '../../lib/form'
import { useFilters } from '../../lib/useFilters'

export function MySchedulePage() {
  const { id } = useMyStudent()
  const { params, set } = useFilters()
  const asked = params.get('week')
  const thisWeek = weekStart(today())
  const monday = isDay(asked) ? weekStart(asked) : thisWeek
  const sunday = addDays(monday, 6)
  const lessons = useQuery({ ...studentLessons(id, monday, sunday), placeholderData: keepPreviousData })
  return (
    <>
      <PageHeader title="Lịch học" note={`Tuần ${formatDayMonth(monday)} – ${formatDate(sunday)}`}>
        <WeekButtons monday={monday} onChange={(week) => set({ week })} />
      </PageHeader>
      <Loaded query={lessons}>
        {(items) => (
          <ul className="my-week">
            {WEEKDAYS.map(({ value, label }, index) => (
              <Day key={value} label={label} day={addDays(monday, index)} lessons={items} />
            ))}
          </ul>
        )}
      </Loaded>
      <Attendance studentId={id} month={monday === thisWeek ? thisMonth() : monday.slice(0, 7)} />
    </>
  )
}

function Day({ label, day, lessons }: { label: string; day: string; lessons: StudentLesson[] }) {
  const planned = lessons.filter((lesson) => lesson.date === day)
  const isToday = day === today()
  return (
    <li className={isToday ? 'is-today' : undefined}>
      <div>
        <strong>{label}</strong>
        <small className="muted">{isToday ? 'Hôm nay' : formatDayMonth(day)}</small>
      </div>
      <div>
        {planned.length === 0 && <span className="muted phone-only">Không có buổi học</span>}
        {planned.map((lesson) => (
          <Lesson key={lesson.id} lesson={lesson} />
        ))}
      </div>
    </li>
  )
}

function Lesson({ lesson }: { lesson: StudentLesson }) {
  const note = lessonNote(lesson)
  const attendance = attendanceText(lesson)
  return (
    <div className={`lesson ${hueOf(lesson.subject)} ${lesson.status === 'CANCELLED' ? 'is-cancelled' : ''}`}>
      <strong>{lesson.className}</strong>
      <span>{timeOf(lesson)}</span>
      {lesson.room && <small>{lesson.room}</small>}
      <small>{lesson.teacher}</small>
      {note && <small className="lesson-note">{note}</small>}
      {attendance && <span className={`badge tone-${attendance.tone}`}>{attendance.label}</span>}
    </div>
  )
}

function Attendance({ studentId, month }: { studentId: string; month: string }) {
  const query = useQuery(studentAttendance(studentId, month))
  const number = Number(month.slice(5))
  return (
    <Loaded query={query}>
      {({ attended, total, late, percent }) =>
        percent === null ? (
          <p className="muted">Tháng {number} chưa có buổi nào được điểm danh.</p>
        ) : (
          <Stats
            items={[
              { label: `Đi học tháng ${number}`, value: `${attended}/${total} buổi` },
              { label: 'Đi muộn', value: late },
              { label: 'Tỷ lệ đi học', value: `${percent}%` },
            ]}
          />
        )
      }
    </Loaded>
  )
}
