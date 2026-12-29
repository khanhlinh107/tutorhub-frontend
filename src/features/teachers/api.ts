import { apiClient } from '../../lib/api/client'

export type AccessStatus = 'ACTIVE' | 'LOCKED'

export interface Teacher {
  id: string
  fullName: string
  email: string
  status: AccessStatus
  joinedAt: string
}

export interface TeacherInvitation {
  id: string
  email: string
  expiresAt: string
  expired: boolean
}

export const teacherApi = {
  list: async () => (await apiClient.get<Teacher[]>('/teachers')).data,
  invitations: async () => (await apiClient.get<TeacherInvitation[]>('/teachers/invitations')).data,
  invite: (email: string) => apiClient.post('/teachers/invitations', { email }),
  cancelInvitation: (id: string) => apiClient.delete(`/teachers/invitations/${id}`),
  setStatus: ({ id, status }: { id: string; status: AccessStatus }) =>
    apiClient.patch(`/teachers/${id}/status`, { status }),
}
