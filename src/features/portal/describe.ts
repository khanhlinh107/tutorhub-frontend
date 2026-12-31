import { formatDayMonth, formatShortMoment, momentOf } from '../../lib/dates'
import { statusOf } from '../attendance/api'
import { formatDuration, formatScore } from '../assignments/describe'
import type { StudentAssignment, StudentLesson, WorkState } from './api'

export const WORK_STATES: Record<WorkState, { label: string; badge: string; action: string }> = {
  TODO: { label: 'Cần nộp', badge: 'badge-warn', action: 'Làm bài' },
  MISSED: { label: 'Không nộp', badge: 'badge-error', action: 'Xem đề' },
  SUBMITTED: { label: 'Chờ công bố điểm', badge: '', action: 'Xem bài' },
  GRADED: { label: 'Đã có điểm', badge: 'badge-ok', action: 'Xem điểm' },
}

/** Toán 9A · nộp 30/01 20:41, or the number of files while there is something to do. */
export function noteOf({ className, submittedAt, files }: StudentAssignment): string {
  if (submittedAt) return `${className} · nộp ${formatShortMoment(momentOf(new Date(submittedAt)))}`
  return files > 0 ? `${className} · ${files} tệp đính kèm` : className
}

export const scoreText = ({ score, maxScore }: { score: number; maxScore: number }) =>
  `${formatScore(score)} trên ${maxScore}`

/** What is special about a lesson; empty for one that takes place as planned. */
export function lessonNote({ status, cancelReason, makeupFor, makeups }: StudentLesson): string {
  if (status === 'CANCELLED') {
    return [
      cancelReason ? `Đã hủy, ${cancelReason}` : 'Đã hủy',
      makeups.length > 0 && `học bù ${makeups.map(formatDayMonth).join(', ')}`,
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return makeupFor ? `Học bù cho ${formatDayMonth(makeupFor)}` : ''
}

/** Có mặt, Đi muộn 10 phút, ... */
export function attendanceText({ attendance, minutesLate }: StudentLesson) {
  if (!attendance) return undefined
  const { label, tone } = statusOf(attendance)
  return { tone, label: minutesLate ? `${label} ${formatDuration(minutesLate)}` : label }
}
