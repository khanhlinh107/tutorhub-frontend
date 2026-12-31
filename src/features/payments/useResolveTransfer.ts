import { useMutation } from '@tanstack/react-query'
import { useRefreshTuition } from '../tuition/useRefreshTuition'
import { paymentApi, type BankTransfer, type Resolution } from './api'

/** Decides about a transfer. A refusal means that something changed meanwhile, so the lists are loaded again as well. */
export function useResolveTransfer(onDone: (transfer: BankTransfer, input: Resolution) => void) {
  const refresh = useRefreshTuition()
  return useMutation({
    mutationFn: paymentApi.resolve,
    onSuccess: async (transfer, input) => {
      await refresh()
      onDone(transfer, input)
    },
    onError: () => void refresh(),
  })
}
