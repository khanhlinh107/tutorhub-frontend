import { formatDate } from '../../lib/form'

/** Both dates are inclusive; an end before the start means the student left before the first lesson. */
export function formatPeriod({ startDate, endDate }: { startDate: string; endDate: string | null }): string {
  if (endDate === null) return `từ ${formatDate(startDate)}`
  if (endDate < startDate) return `hủy trước ngày vào học ${formatDate(startDate)}`
  return `${formatDate(startDate)} – ${formatDate(endDate)}`
}
