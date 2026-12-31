import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '../../lib/api/client'
import type { AttendanceStatus } from '../attendance/api'
import type { StoredFile } from '../files/api'
import type { LessonStatus } from '../schedule/api'
import { studentApi } from '../students/api'

/** TODO: nothing handed in yet, still possible. MISSED: no longer possible. SUBMITTED: the grade is not published. */
export type WorkState = 'TODO' | 'MISSED' | 'SUBMITTED' | 'GRADED'

export interface StudentAssignment {
  id: string
  classId: string
  className: string
  subject: string
  title: string
  /** Vietnam moment. */
  dueAt: string
  overdue: boolean
  maxScore: number
  /** Number of attached files. */
  files: number
  state: WorkState
  submittedAt: string | null
  score: number | null
  /** When the grade was published. */
  gradedAt: string | null
}

export interface OwnWork {
  attemptNo: number
  submittedAt: string
  minutesLate: number
  content: string | null
  files: StoredFile[]
  /** These three stay empty until the grade is published. */
  score: number | null
  feedback: string | null
  gradedBy: string | null
}

export interface StudentAssignmentDetail
  extends Pick<
    StudentAssignment,
    'id' | 'classId' | 'className' | 'subject' | 'title' | 'dueAt' | 'overdue' | 'maxScore' | 'state'
  > {
  description: string | null
  allowResubmit: boolean
  /** False after leaving the class; the attached files are closed then. */
  inClass: boolean
  files: StoredFile[]
  canSubmit: boolean
  work: OwnWork | null
}

export interface StudentLesson {
  id: string
  classId: string
  className: string
  subject: string
  date: string
  startTime: string
  endTime: string
  teacher: string
  room: string | null
  status: LessonStatus
  cancelReason: string | null
  /** The day of the lesson this one makes up for. */
  makeupFor: string | null
  /** Days of the lessons that make up for this one. */
  makeups: string[]
  attendance: AttendanceStatus | null
  minutesLate: number | null
}

export interface MonthAttendance {
  month: string
  attended: number
  total: number
  late: number
  /** Null without a lesson in the month. */
  percent: number | null
}

const get = async <T>(url: string, params?: object) => (await apiClient.get<T>(url, { params })).data

export const portalApi = {
  submit: async ({
    assignmentId,
    ...input
  }: {
    assignmentId: string
    content: string | null
    fileIds: string[]
    /** The attempt this one replaces, 0 for none. */
    previousAttempt: number
  }) => (await apiClient.post<StudentAssignmentDetail>(`/assignments/${assignmentId}/submissions`, input)).data,
}

/** The profiles behind the account: the student's own, or those of a parent's children. */
export const myStudents = queryOptions({
  queryKey: ['students', 'mine'],
  queryFn: async () => (await studentApi.search({ page: 0, size: 100 })).items,
})

// Teachers add homework and grades at any time, so what is open is always asked for again.

export const studentAssignments = (studentId: string) =>
  queryOptions({
    queryKey: ['portal', studentId, 'assignments'],
    queryFn: () => get<StudentAssignment[]>(`/students/${studentId}/assignments`),
    staleTime: 0,
  })

export const studentAssignment = (studentId: string, id: string) =>
  queryOptions({
    queryKey: ['portal', studentId, 'assignments', id],
    queryFn: () => get<StudentAssignmentDetail>(`/students/${studentId}/assignments/${id}`),
    staleTime: 0,
  })

export const studentLessons = (studentId: string, from: string, to: string) =>
  queryOptions({
    queryKey: ['portal', studentId, 'lessons', from, to],
    queryFn: () => get<StudentLesson[]>(`/students/${studentId}/lessons`, { from, to }),
  })

export const studentAttendance = (studentId: string, month: string) =>
  queryOptions({
    queryKey: ['portal', studentId, 'attendance', month],
    queryFn: () => get<MonthAttendance>(`/students/${studentId}/attendance`, { month }),
  })
