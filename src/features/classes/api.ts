import { apiClient } from '../../lib/api/client'
import type { EnrollmentStatus } from '../students/api'

export type ClassStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED'

export interface Admissions {
  open: boolean
  info: string | null
}

export interface StudyClass {
  id: string
  name: string
  subject: string
  capacity: number
  activeStudents: number
  status: ClassStatus
  teachers: { id: string; fullName: string; since: string }[]
  /** Whether the class is on the public admissions page, and what families read there. */
  admissions: Admissions
}

export interface ClassDetails {
  name: string
  subject: string
  capacity: number
}

/** What one student pays less. `value` is a percentage or an amount per month. */
export interface Discount {
  type: 'NONE' | 'PERCENT' | 'AMOUNT'
  value: number
}

export interface Enrollment {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  startDate: string
  endDate: string | null
  status: EnrollmentStatus
  /** Only the owner receives it. */
  discount: Discount | null
}

export const CLASS_STATUS_LABELS: Record<ClassStatus, string> = {
  DRAFT: 'Bản nháp',
  ACTIVE: 'Đang mở',
  CLOSED: 'Đã đóng',
}

export const freePlaces = (item: StudyClass) => Math.max(0, item.capacity - item.activeStudents)

export const classApi = {
  list: async () => (await apiClient.get<StudyClass[]>('/classes')).data,
  get: async (id: string) => (await apiClient.get<StudyClass>(`/classes/${id}`)).data,
  create: async (input: { details: ClassDetails; status: ClassStatus }) =>
    (await apiClient.post<StudyClass>('/classes', input)).data,
  update: ({ id, ...input }: { id: string; details?: ClassDetails; status?: ClassStatus; admissions?: Admissions }) =>
    apiClient.patch(`/classes/${id}`, input),
  assignTeacher: ({ id, teacherId }: { id: string; teacherId: string }) =>
    apiClient.post(`/classes/${id}/teachers`, { teacherId }),
  unassignTeacher: ({ id, teacherId }: { id: string; teacherId: string }) =>
    apiClient.delete(`/classes/${id}/teachers/${teacherId}`),
  enrollments: async (id: string) => (await apiClient.get<Enrollment[]>(`/classes/${id}/enrollments`)).data,
  enroll: ({ id, ...input }: { id: string; studentId: string; startDate: string }) =>
    apiClient.post(`/classes/${id}/enrollments`, input),
  /** Without {@link endDate} the server uses today, or cancels an enrollment that has not started. */
  withdraw: ({ id, enrollmentId, endDate }: { id: string; enrollmentId: string; endDate?: string }) =>
    apiClient.patch(`/classes/${id}/enrollments/${enrollmentId}`, { status: 'WITHDRAWN', endDate }),
  changeStart: ({ id, enrollmentId, startDate }: { id: string; enrollmentId: string; startDate: string }) =>
    apiClient.patch(`/classes/${id}/enrollments/${enrollmentId}`, { startDate }),
  setDiscount: ({
    id,
    enrollmentId,
    ...discount
  }: {
    id: string
    enrollmentId: string
    type: Discount['type']
    /** Left out for NONE. */
    value?: number
  }) => apiClient.patch(`/classes/${id}/enrollments/${enrollmentId}`, { discount }),
}

export const classDetails = ({ name, subject, capacity }: Record<string, string>): ClassDetails => ({
  name,
  subject,
  capacity: Number(capacity),
})
