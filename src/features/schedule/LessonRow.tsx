import type { ReactNode } from 'react'
import type { Lesson } from './api'
import { placeOf, timeOf } from './describe'
import { hueOf } from './hue'

/** One lesson in a list. The title is the class, or the day in the list of one class. */
export function LessonRow({
  lesson,
  title = lesson.className,
  day,
  children,
}: {
  lesson: Lesson
  title?: string
  day?: string
  children: ReactNode
}) {
  return (
    <li>
      <div>
        <strong className={hueOf(lesson.subject)}>
          <span className="dot" />
          {title}
        </strong>
        <small className="muted">{[day, timeOf(lesson), placeOf(lesson)].filter(Boolean).join(' · ')}</small>
      </div>
      <div className="actions">{children}</div>
    </li>
  )
}
