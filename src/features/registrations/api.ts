import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '../../lib/api/client'
import type { Page } from '../../lib/paging'
import type { ProfileStatus, Relationship } from '../students/api'
import type { CurrentFee } from '../tuition/api'

export type RegistrationStatus = 'PENDING' | 'WAITLISTED' | 'APPROVED' | 'REJECTED'
export type Decision = 'APPROVE' | 'WAITLIST' | 'REJECT'

export interface OpenClass {
  id: string
  name: string
  subject: string
  info: string | null
  freePlaces: number
  /** This month's price; null when the class has none. */
  fee: CurrentFee | null
}

export interface RegistrationForm {
  classId: string
  studentName: string
  dateOfBirth: string | null
  guardianName: string
  relationship: Relationship
  email: string
  phone: string | null
}

/** An existing student with the same name as in the request. */
export interface StudentMatch {
  id: string
  code: string
  fullName: string
  dateOfBirth: string | null
  status: ProfileStatus
  sameContact: boolean
  inClass: boolean
}

export interface Registration {
  id: string
  classId: string
  className: string
  freePlaces: number
  studentName: string
  dateOfBirth: string | null
  guardianName: string
  relationship: Relationship
  email: string
  phone: string | null
  status: RegistrationStatus
  submittedAt: string
  decidedAt: string | null
  note: string | null
  studentId: string | null
  matches: StudentMatch[]
}

export interface DecisionInput {
  id: string
  decision: Decision
  studentId?: string
  confirmNew?: boolean
  startDate?: string
  note?: string
}

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  PENDING: 'Chờ duyệt',
  WAITLISTED: 'Chờ chỗ',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Đã từ chối',
}

/** Used without an account by families. */
export const admissionsApi = {
  page: async (slug: string) =>
    (await apiClient.get<{ organizationName: string; classes: OpenClass[] }>(`/public/${slug}/classes`)).data,
  submit: ({ slug, ...form }: RegistrationForm & { slug: string }) =>
    apiClient.post(`/public/${slug}/registrations`, form),
  verify: async ({ slug, token }: { slug: string; token: string }) =>
    (
      await apiClient.post<{ organizationName: string; className: string; studentName: string }>(
        `/public/${slug}/registrations/verify`,
        { token },
      )
    ).data,
}

export const registrationApi = {
  list: async (params: { status: RegistrationStatus; page: number; size?: number }) =>
    (await apiClient.get<Page<Registration>>('/registrations', { params })).data,
  decide: async ({ id, ...input }: DecisionInput) =>
    (await apiClient.patch<Registration>(`/registrations/${id}/decision`, input)).data,
}

/** How many requests wait for a decision. */
export const pendingRegistrations = queryOptions({
  queryKey: ['registrations', 'count'],
  queryFn: async () => (await registrationApi.list({ status: 'PENDING', page: 0, size: 1 })).total,
  staleTime: 0, // families send requests at any time
})
