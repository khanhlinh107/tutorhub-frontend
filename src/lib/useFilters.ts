import { useSearchParams } from 'react-router-dom'

/** Filters of a list, kept in the address so that "back" and a shared link show the same list. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  /** The address after a change. An empty text removes a filter, and every change starts at the first page. */
  const withParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }
  return {
    params,
    page: Number(params.get('page')) || 0,
    withParams,
    set: (changes: Record<string, string>) =>
      setParams(withParams(changes), { replace: true, preventScrollReset: true }),
  }
}
