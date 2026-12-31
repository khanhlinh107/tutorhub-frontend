import { useQueryClient } from '@tanstack/react-query'

/** Class size, roster and student lists all change together; closing a class also cancels its lessons. */
export function useRefreshClass(id: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [['class', id], ['classes'], ['students'], ['student'], ['sessions']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}
