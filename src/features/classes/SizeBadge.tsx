import { freePlaces, type StudyClass } from './api'

const ALMOST_FULL = 2

/** Class size with a warning before and when the class is full. */
export function SizeBadge({ item }: { item: StudyClass }) {
  const free = freePlaces(item)
  const [style, note] =
    free === 0 ? ['badge-error', ' · Đã đầy'] : free <= ALMOST_FULL ? ['badge-warn', ` · Còn ${free} chỗ`] : ['', '']
  return (
    <span className={`badge ${style}`}>
      Sĩ số {item.activeStudents}/{item.capacity}
      {note}
    </span>
  )
}
