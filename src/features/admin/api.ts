import { apiClient } from '../../lib/api/client'
import type { OrganizationModel, PlanCode } from '../auth/api'

export interface OrganizationRow {
  id: string
  name: string
  model: OrganizationModel
  status: 'ACTIVE' | 'LOCKED'
  plan: PlanCode
  planEndsAt: string | null
  createdAt: string
}

export interface OrganizationPage {
  items: OrganizationRow[]
  page: number
  size: number
  total: number
}

export const adminApi = {
  organizations: async (page: number) =>
    (await apiClient.get<OrganizationPage>('/admin/organizations', { params: { page } })).data,
  activatePlan: ({ id, ...input }: { id: string; plan: PlanCode; months: number; note: string }) =>
    apiClient.post(`/admin/organizations/${id}/subscriptions`, input),
}
