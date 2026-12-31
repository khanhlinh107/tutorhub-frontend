import { apiClient } from '../../lib/api/client'
import type { Page } from '../../lib/paging'
import type { StoredFile } from '../files/api'

export interface Material {
  id: string
  classId: string
  className: string
  subject: string
  title: string
  description: string | null
  file: StoredFile
  addedBy: string
  addedAt: string
}

export interface MaterialFilter {
  classId?: string
  q?: string
  page: number
  size?: number
}

export const materialApi = {
  /** Of one student, or of the classes the user works with. */
  list: async ({ studentId, ...params }: MaterialFilter & { studentId?: string }) =>
    (await apiClient.get<Page<Material>>(studentId ? `/students/${studentId}/materials` : '/materials', { params }))
      .data,
  add: async ({
    classId,
    ...input
  }: {
    classId: string
    title: string
    description: string | null
    fileId: string
  }) => (await apiClient.post<Material>(`/classes/${classId}/materials`, input)).data,
  update: async ({ id, ...input }: { id: string; title: string; description: string | null }) =>
    (await apiClient.patch<Material>(`/materials/${id}`, input)).data,
  remove: (id: string) => apiClient.delete(`/materials/${id}`),
}
