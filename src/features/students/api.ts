import { apiClient } from '../../lib/api/client'
import type { Page } from '../../lib/paging'

export type ProfileStatus = 'ACTIVE' | 'ARCHIVED'
export type AccountStatus = 'NONE' | 'INVITED' | 'ACTIVE'
export type Relationship = 'FATHER' | 'MOTHER' | 'OTHER'
export type EnrollmentStatus = 'ACTIVE' | 'WITHDRAWN'

export interface Student {
  id: string
  code: string
  fullName: string
  dateOfBirth: string | null
  status: ProfileStatus
  classes: { id: string; name: string }[]
}

export interface StudentDetail extends Omit<Student, 'classes'> {
  enrollments: {
    id: string
    classId: string
    className: string
    subject: string
    startDate: string
    endDate: string | null
    status: EnrollmentStatus
  }[]
  /** Only the owner receives the account and the guardians. */
  account: { status: AccountStatus; email: string | null } | null
  guardians: LinkedGuardian[] | null
}

export interface Guardian {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  status: ProfileStatus
  account: AccountStatus
  students: { id: string; fullName: string }[]
}

export interface LinkedGuardian {
  relationship: Relationship
  guardian: Guardian
}

export interface StudentProfile {
  fullName: string
  code: string | null
  dateOfBirth: string | null
}

export interface GuardianProfile {
  fullName: string
  email: string | null
  phone: string | null
}

export interface SearchParams {
  q?: string
  status?: ProfileStatus
  page: number
  size?: number
}

export const RELATIONSHIP_LABELS: Record<Relationship, string> = {
  MOTHER: 'Mẹ',
  FATHER: 'Bố',
  OTHER: 'Người giám hộ khác',
}

export const studentApi = {
  search: async (params: SearchParams) => (await apiClient.get<Page<Student>>('/students', { params })).data,
  get: async (id: string) => (await apiClient.get<StudentDetail>(`/students/${id}`)).data,
  create: async (profile: StudentProfile) => (await apiClient.post<StudentDetail>('/students', profile)).data,
  update: async ({ id, ...input }: { id: string; profile?: StudentProfile; status?: ProfileStatus }) =>
    (await apiClient.patch<StudentDetail>(`/students/${id}`, input)).data,
  invite: ({ id, email }: { id: string; email: string }) => apiClient.post(`/students/${id}/invitation`, { email }),
  linkGuardian: ({ id, ...input }: { id: string; relationship: Relationship } & (
    | { guardianId: string }
    | { profile: GuardianProfile }
  )) => apiClient.post(`/students/${id}/guardians`, input),
  unlinkGuardian: ({ id, guardianId }: { id: string; guardianId: string }) =>
    apiClient.delete(`/students/${id}/guardians/${guardianId}`),
}

export const guardianApi = {
  search: async (params: SearchParams) => (await apiClient.get<Page<Guardian>>('/guardians', { params })).data,
  update: ({ id, ...input }: { id: string; profile?: GuardianProfile; status?: ProfileStatus }) =>
    apiClient.patch(`/guardians/${id}`, input),
  invite: (id: string) => apiClient.post(`/guardians/${id}/invitation`),
}

export const studentProfile = ({ fullName, dateOfBirth, code }: Record<string, string>): StudentProfile => ({
  fullName,
  dateOfBirth: dateOfBirth || null,
  code: code || null,
})

export const guardianProfile = ({ fullName, phone, email }: Record<string, string>): GuardianProfile => ({
  fullName,
  phone: phone || null,
  email: email || null,
})
