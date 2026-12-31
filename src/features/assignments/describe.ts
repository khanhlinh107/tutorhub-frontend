import { timeOfMoment } from '../../lib/dates'
import { today } from '../../lib/form'
import type { AssignmentRow, AssignmentStatus } from './api'

const DAY_MS = 86_400_000

export const ASSIGNMENT_TABS: { status: AssignmentStatus; label: string; empty: string }[] = [
  { status: 'PUBLISHED', label: 'Đang mở', empty: 'Không có bài tập nào đang mở.' },
  { status: 'DRAFT', label: 'Bản nháp', empty: 'Không có bản nháp nào.' },
  { status: 'CLOSED', label: 'Đã đóng', empty: 'Chưa có bài tập nào đã đóng.' },
]

export function stateOf({ status, overdue }: Pick<AssignmentRow, 'status' | 'overdue'>) {
  if (status === 'DRAFT') return { label: 'Bản nháp', badge: '' }
  if (status === 'CLOSED') return { label: 'Đã đóng', badge: '' }
  return overdue ? { label: 'Đã quá hạn', badge: 'badge-warn' } : { label: 'Đang nhận bài', badge: 'badge-ok' }
}

/** 8,5 */
export const formatScore = (score: number) => score.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

/** A typed score with a comma or a point; undefined when it is not a number with at most two decimals. */
export const parseScore = (text: string) =>
  /^\d{1,3}([.,]\d{1,2})?$/.test(text.trim()) ? Number(text.trim().replace(',', '.')) : undefined

/** Text for the browser's own message at the field; empty when the score is fine. */
export function scoreProblem(text: string, maxScore: number): string {
  const score = parseScore(text)
  if (text.trim() === '' || (score !== undefined && score <= maxScore)) return ''
  return `Nhập số từ 0 đến ${maxScore}, tối đa hai chữ số thập phân. Ví dụ: 8,5.`
}

/** 45 phút, 1 giờ 15 phút or 2 ngày 3 giờ */
export function formatDuration(minutes: number): string {
  const [days, hours, rest] = [Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60]
  const parts = days > 0 ? [days && `${days} ngày`, hours && `${hours} giờ`] : [hours && `${hours} giờ`, rest && `${rest} phút`]
  return parts.filter(Boolean).join(' ')
}

export const punctuality = (minutesLate: number) =>
  minutesLate > 0 ? `muộn ${formatDuration(minutesLate)}` : 'đúng hạn'

/** còn 7 ngày; hours and minutes on the last day */
export function timeLeft(dueAt: string): string {
  const days = (Date.parse(dueAt.slice(0, 10)) - Date.parse(today())) / DAY_MS
  if (days > 0) return `còn ${days} ngày`
  const minutes = Math.floor((timeOfMoment(dueAt).getTime() - Date.now()) / 60_000)
  if (minutes < 1) return 'sắp hết hạn'
  return `còn ${minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ`}`
}
