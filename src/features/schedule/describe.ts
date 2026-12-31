import { formatDayMonth } from '../../lib/dates'
import type { Lesson, RoomRef, TeacherRef } from './api'

export const timeOf = ({ startTime, endTime }: { startTime: string; endTime: string }) => `${startTime}–${endTime}`

/** Phòng 101 · Trần Văn Nam */
export const placeOf = ({ room, teacher }: { room: RoomRef | null; teacher: TeacherRef }) =>
  [room?.name, teacher.fullName].filter(Boolean).join(' · ')

/** What is special about a lesson, or nothing for one that simply is planned. */
export function noteOf(lesson: Lesson): string {
  if (lesson.status === 'CANCELLED') return lesson.cancelReason ? `Đã hủy, ${lesson.cancelReason}` : 'Đã hủy'
  const notes = [
    lesson.makeupOf && `Học bù cho ${formatDayMonth(lesson.makeupOf.date)}`,
    lesson.date !== lesson.originalDate && !lesson.makeupOf && `Dời từ ${formatDayMonth(lesson.originalDate)}`,
    lesson.status === 'HELD' && 'Đã điểm danh',
  ]
  return notes.filter(Boolean).join(' · ')
}

/** Everything at once, for a tooltip and for screen readers. */
export const describeLesson = (lesson: Lesson, day: string) =>
  [lesson.className, day, timeOf(lesson), placeOf(lesson), noteOf(lesson)].filter(Boolean).join(', ')
