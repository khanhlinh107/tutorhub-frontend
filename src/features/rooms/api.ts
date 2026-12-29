import { apiClient } from '../../lib/api/client'

export interface Room {
  id: string
  name: string
  capacity: number
  status: 'ACTIVE' | 'ARCHIVED'
}

export const roomApi = {
  list: async () => (await apiClient.get<Room[]>('/rooms')).data,
  create: (input: { name: string; capacity: number }) => apiClient.post('/rooms', input),
  update: ({ id, ...input }: { id: string } & Partial<Omit<Room, 'id'>>) => apiClient.patch(`/rooms/${id}`, input),
}
