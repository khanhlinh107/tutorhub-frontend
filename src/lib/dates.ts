import { formatDate } from './form'

const DAY_MS = 86_400_000

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'

export const WEEKDAYS: { value: DayOfWeek; label: string; short: string }[] = [
  { value: 'MONDAY', label: 'Thứ Hai', short: 'T2' },
  { value: 'TUESDAY', label: 'Thứ Ba', short: 'T3' },
  { value: 'WEDNESDAY', label: 'Thứ Tư', short: 'T4' },
  { value: 'THURSDAY', label: 'Thứ Năm', short: 'T5' },
  { value: 'FRIDAY', label: 'Thứ Sáu', short: 'T6' },
  { value: 'SATURDAY', label: 'Thứ Bảy', short: 'T7' },
  { value: 'SUNDAY', label: 'Chủ Nhật', short: 'CN' },
]

// Days are yyyy-MM-dd strings of the Vietnam calendar. All arithmetic runs in UTC, so no time zone can shift a day.

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10)

export const weekdayOf = (day: string) => WEEKDAYS[(new Date(day).getUTCDay() + 6) % 7]

/** Monday of the week that contains the day. */
export const weekStart = (day: string) => addDays(day, -WEEKDAYS.indexOf(weekdayOf(day)))

/** 02/02 */
export const formatDayMonth = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`

/** Thứ Ba, 02/02/2027 */
export const formatLongDay = (day: string) => `${weekdayOf(day).label}, ${formatDate(day)}`

// Months are yyyy-MM strings.

/** 2027-02 to 02/2027 */
export const monthNumber = (month: string) => `${month.slice(5, 7)}/${month.slice(0, 4)}`

/** 2027-02 to Tháng 02/2027 */
export const formatMonth = (month: string) => `Tháng ${monthNumber(month)}`

export const addMonths = (month: string, count: number) =>
  new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + count)).toISOString().slice(0, 7)

/** The month and those before it, newest first. */
export const monthsBack = (month: string, count: number) =>
  Array.from({ length: count }, (_, back) => addMonths(month, -back))

export const isMonth = (value: string | null): value is string =>
  value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)

export const isDay = (value: string | null): value is string =>
  value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
