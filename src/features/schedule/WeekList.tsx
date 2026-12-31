import { addDays, formatDayMonth, WEEKDAYS } from '../../lib/dates'
import { today } from '../../lib/form'
import type { Lesson } from './api'
import { noteOf, placeOf, timeOf } from './describe'
import { hueOf } from './hue'

/** The same week for a phone: one day under the other. */
export function WeekList({
  monday,
  lessons,
  onOpen,
}: {
  monday: string
  lessons: Lesson[]
  onOpen: (lesson: Lesson) => void
}) {
  return (
    <ul className="card list week-list">
      {WEEKDAYS.map(({ value, label }, index) => {
        const day = addDays(monday, index)
        const planned = lessons.filter((lesson) => lesson.date === day)
        return (
          <li key={value} className={day === today() ? 'is-today' : undefined}>
            <div>
              <strong>{label}</strong>
              <small className="muted">{day === today() ? 'Hôm nay' : formatDayMonth(day)}</small>
            </div>
            <div>
              {planned.length === 0 && <span className="muted">Không có buổi học</span>}
              {planned.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  className={`lesson ${hueOf(lesson.subject)} ${lesson.status === 'CANCELLED' ? 'is-cancelled' : ''}`}
                  onClick={() => onOpen(lesson)}
                >
                  <strong>{lesson.className}</strong>
                  <span>{timeOf(lesson)}</span>
                  <small>{placeOf(lesson)}</small>
                  <small className="lesson-note">{noteOf(lesson)}</small>
                </button>
              ))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
