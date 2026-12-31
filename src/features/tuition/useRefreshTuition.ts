import { useQueryClient } from '@tanstack/react-query'

/** Prices, discounts, invoices and payments decide each other's amounts, so all of them are loaded again. */
export function useRefreshTuition() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [['invoices'], ['payments'], ['fees'], ['class'], ['student']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}
