import { apiClient } from '../../lib/api/client'
import type { Me, OrganizationModel, PlanSummary } from '../auth/api'

export interface Organization {
  id: string
  name: string
  slug: string
  model: OrganizationModel
  bankBin: string | null
  bankAccountNo: string | null
  bankAccountName: string | null
  plan: PlanSummary
  /** What counts towards the plan limits. */
  usage: { classes: number; students: number }
}

export interface OrganizationUpdate {
  name?: string
  model?: OrganizationModel
  bankAccount?: { bin: string; accountNo: string; accountName: string }
}

export const organizationApi = {
  get: async () => (await apiClient.get<Organization>('/organization')).data,
  update: async (input: OrganizationUpdate) => (await apiClient.patch<Organization>('/organization', input)).data,
}

/** Teachers and rooms need the Business plan and the center model, same rule as the backend. */
export function hasCenterFeatures(organization: Me['organization']): boolean {
  return organization?.model === 'CENTER' && organization.plan.features.includes('MULTI_TEACHER')
}

/** Whether grading is the user's own work. The owner of a center leaves it to the teachers. */
export function gradesWork(me: Me | null): boolean {
  return me?.role === 'TEACHER' || (me?.role === 'OWNER' && !hasCenterFeatures(me.organization))
}

/** Bank identification numbers used by VietQR. */
export const BANKS: Record<string, string> = {
  '970405': 'Agribank',
  '970416': 'ACB',
  '970418': 'BIDV',
  '970437': 'HDBank',
  '970422': 'MB Bank',
  '970403': 'Sacombank',
  '970443': 'SHB',
  '970407': 'Techcombank',
  '970423': 'TPBank',
  '970441': 'VIB',
  '970436': 'Vietcombank',
  '970415': 'VietinBank',
  '970432': 'VPBank',
}
