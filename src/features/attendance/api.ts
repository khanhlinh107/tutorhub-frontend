import { apiClient } from '../../lib/api/client'
import type { Lesson, LessonStatus } from '../schedule/api'

export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT_EXCUSED' | 'ABSENT_UNEXCUSED'

export interface SheetRow {
  enrollmentId: string
  studentId: string
  code: string
  fullName: string
  /** Missing until the attendance is saved for the first time. */
  status: AttendanceStatus | null
  lateMinutes: number | null
  note: string | null
  /** In the last lesson that was held before this one. */
  previous: AttendanceStatus | null
}

export interface AttendanceEdit {
  at: string
  by: string
  studentName: string
  from: AttendanceStatus
  to: AttendanceStatus
  reason: string | null
}

export interface AttendanceSheet {
  session: Lesson
  version: number
  students: SheetRow[]
  history: AttendanceEdit[]
}

export interface AttendanceRecord {
  enrollmentId: string
  status: AttendanceStatus
  lateMinutes?: number
  note?: string
}

export interface MonthlyAttendance {
  month: string
  /** Students under this percentage need attention. */
  warnBelow: number
  lessons: { id: string; date: string; status: LessonStatus; makeupFor: string | null }[]
  students: {
    enrollmentId: string
    studentId: string
    code: string
    fullName: string
    statuses: Record<string, AttendanceStatus>
    attended: number
    total: number
    percent: number | null
  }[]
}

export const attendanceApi = {
  get: async (lessonId: string) => (await apiClient.get<AttendanceSheet>(`/sessions/${lessonId}/attendance`)).data,
  save: async ({
    lessonId,
    ...input
  }: {
    lessonId: string
    version: number
    records: AttendanceRecord[]
    reason?: string
  }) => (await apiClient.put<AttendanceSheet>(`/sessions/${lessonId}/attendance`, input)).data,
  month: async (classId: string, month: string) =>
    (await apiClient.get<MonthlyAttendance>(`/classes/${classId}/attendance`, { params: { month } })).data,
}

/** `mark` is the letter used in the monthly table. */
export const STATUSES: { value: AttendanceStatus; label: string; short: string; mark: string; tone: string }[] = [
  { value: 'PRESENT', label: 'Có mặt', short: 'Có mặt', mark: '✓', tone: 'ok' },
  { value: 'LATE', label: 'Đi muộn', short: 'Đi muộn', mark: 'M', tone: 'warn' },
  { value: 'ABSENT_EXCUSED', label: 'Vắng có phép', short: 'Có phép', mark: 'P', tone: 'soft' },
  { value: 'ABSENT_UNEXCUSED', label: 'Vắng không phép', short: 'Không phép', mark: 'K', tone: 'error' },
]

export const statusOf = (value: AttendanceStatus) => STATUSES.find((status) => status.value === value)!
