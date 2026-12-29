import { apiClient, type TokenResponse } from '../../lib/api/client'

export type Role = 'OWNER' | 'TEACHER' | 'PARENT' | 'STUDENT' | 'SUPER_ADMIN'
export type OrganizationModel = 'SMALL_CLASS' | 'CENTER'
export type PlanCode = 'FREE' | 'PREMIUM' | 'BUSINESS'

export interface PlanSummary {
  code: PlanCode
  endsAt: string | null
  maxClasses: number | null
  maxStudents: number | null
  features: string[]
}

export interface Me {
  id: string
  email: string
  fullName: string
  role: Role
  membershipId: string | null
  organization: { id: string; name: string; model: OrganizationModel; plan: PlanSummary } | null
  memberships: { id: string; organizationId: string; organizationName: string; role: Role }[]
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: 'Chủ đơn vị',
  TEACHER: 'Giáo viên',
  PARENT: 'Phụ huynh',
  STUDENT: 'Học sinh',
  SUPER_ADMIN: 'Quản trị nền tảng',
}
export const PLAN_LABELS: Record<PlanCode, string> = { FREE: 'Free', PREMIUM: 'Premium', BUSINESS: 'Business' }
export const MODEL_LABELS: Record<OrganizationModel, string> = { SMALL_CLASS: 'Lớp nhỏ', CENTER: 'Trung tâm' }

export interface RegisterInput {
  fullName: string
  email: string
  password: string
  organizationName: string
}

export interface InvitationPreview {
  organizationName: string
  email: string
  role: Role
  accountExists: boolean
}

export const authApi = {
  register: (input: RegisterInput) => apiClient.post('/auth/register', input),
  resendVerification: (email: string) => apiClient.post('/auth/resend-verification', { email }),
  verifyEmail: (token: string) => apiClient.post('/auth/verify-email', { token }),
  forgotPassword: (email: string) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => apiClient.post('/auth/reset-password', { token, password }),
  previewInvitation: async (token: string) =>
    (await apiClient.post<InvitationPreview>('/auth/invitations/preview', { token })).data,
  acceptInvitation: (input: { token: string; fullName?: string; password?: string }) =>
    apiClient.post('/auth/invitations/accept', input),
  login: async (email: string, password: string) =>
    (await apiClient.post<TokenResponse>('/auth/login', { email, password })).data,
  logout: () => apiClient.post('/auth/logout'),
  switchOrganization: async (membershipId: string) =>
    (await apiClient.post<TokenResponse>('/auth/switch-organization', { membershipId })).data,
  me: async () => (await apiClient.get<Me>('/users/me')).data,
}
