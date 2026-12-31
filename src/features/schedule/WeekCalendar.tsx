import type { CSSProperties } from 'react'
import { addDays, formatDayMonth, WEEKDAYS } from '../../lib/dates'
import { today } from '../../lib/form'
import type { Lesson } from './api'
import { describeLesson, noteOf } from './describe'
import { hueOf } from './hue'
import { placeInLanes } from './lanes'

const HOUR_PX = 60

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** One week as a time grid. Lessons at the same time share the width of the day. */
export function WeekCalendar({
  monday,
  lessons,
  onOpen,
}: {
  monday: string
  lessons: Lesson[]
  onOpen: (lesson: Lesson) => void
}) {
  // At least five hours, so one lesson does not fill the screen.
  const firstHour = Math.min(19, ...lessons.map((lesson) => Math.floor(minutes(lesson.startTime) / 60)))
  const lastHour = Math.max(firstHour + 5, ...lessons.map((lesson) => Math.ceil(minutes(lesson.endTime) / 60)))
  const hours = Array.from({ length: lastHour - firstHour }, (_, index) => firstHour + index)

  return (
    <div className="week card" style={{ '--hour': `${HOUR_PX}px`, '--hours': hours.length } as CSSProperties}>
      <div className="week-hours" aria-hidden="true">
        {hours.map((hour) => (
          <span key={hour}>{`${hour}:00`}</span>
        ))}
      </div>
      {WEEKDAYS.map(({ value, label, short }, index) => {
        const day = addDays(monday, index)
        const placed = placeInLanes(lessons.filter((lesson) => lesson.date === day))
        const lanes = Math.max(1, ...placed.map((entry) => entry.lanes))
        const title = `${label} ${formatDayMonth(day)}`
        return (
          <section key={value} aria-label={title} className="week-day" style={{ '--lanes': lanes } as CSSProperties}>
            <h2 className={day === today() ? 'is-today' : undefined}>
              <span className="muted">{short}</span> {formatDayMonth(day)}
            </h2>
            <ul>
              {placed.map(({ item: lesson, lane, lanes: count }) => (
                <li
                  key={lesson.id}
                  style={{
                    top: ((minutes(lesson.startTime) - firstHour * 60) / 60) * HOUR_PX,
                    height: ((minutes(lesson.endTime) - minutes(lesson.startTime)) / 60) * HOUR_PX,
                    left: `${(lane / count) * 100}%`,
                    width: `${100 / count}%`,
                  }}
                >
                  <button
                    type="button"
                    className={`lesson ${hueOf(lesson.subject)} ${lesson.status === 'CANCELLED' ? 'is-cancelled' : ''}`}
                    title={describeLesson(lesson, title)}
                    aria-label={describeLesson(lesson, title)}
                    onClick={() => onOpen(lesson)}
                  >
                    <strong>{lesson.className}</strong>
                    {noteOf(lesson) && <small className="lesson-note">{noteOf(lesson)}</small>}
                    {lesson.room && <small>{lesson.room.name}</small>}
                    <small>{lesson.teacher.fullName}</small>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
