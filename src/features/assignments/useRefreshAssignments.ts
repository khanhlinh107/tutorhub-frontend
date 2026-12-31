import { useQueryClient } from '@tanstack/react-query'
import type { AssignmentDetail } from './api'

/** Lists and counts are loaded again; the changed assignment itself is already known. */
export function useRefreshAssignments() {
  const queryClient = useQueryClient()
  return async (changed?: AssignmentDetail) => {
    await queryClient.invalidateQueries({ queryKey: ['assignments'] })
    if (changed) queryClient.setQueryData(['assignments', 'one', changed.id], changed)
  }
}
