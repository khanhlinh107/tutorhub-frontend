import { useQueryClient } from '@tanstack/react-query'

/** Class size, roster and student lists all change together. */
export function useRefreshClass(id: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [['class', id], ['classes'], ['students'], ['student']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}
