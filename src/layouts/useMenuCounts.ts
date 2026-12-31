import { useQuery } from '@tanstack/react-query'
import type { Me } from '../features/auth/api'
import { bankTransfers } from '../features/payments/api'
import { pendingRegistrations } from '../features/registrations/api'

/** How much waits for a decision behind each menu item. */
export function useMenuCounts(me: Me | null): Record<string, number | undefined> {
  const enabled = me?.role === 'OWNER'
  const registrations = useQuery({ ...pendingRegistrations, enabled })
  const transfers = useQuery({ ...bankTransfers('PENDING'), enabled, select: ({ counts }) => counts.PENDING })
  return { '/registrations': registrations.data, '/payments': transfers.data }
}
