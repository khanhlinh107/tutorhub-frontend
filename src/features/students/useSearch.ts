import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { Page } from '../../lib/paging'
import { useDebounced } from '../../lib/useDebounced'
import type { ProfileStatus, SearchParams } from './api'

/** State of a searchable list. Changing the filter goes back to the first page. */
export function useSearch<T>(key: string, search: (params: SearchParams) => Promise<Page<T>>) {
  const [filter, setFilter] = useState<{ text: string; status: ProfileStatus }>({ text: '', status: 'ACTIVE' })
  const [page, setPage] = useState(0)
  const q = useDebounced(filter.text.trim())
  const query = useQuery({
    queryKey: [key, q, filter.status, page],
    queryFn: () => search({ q: q || undefined, status: filter.status, page }),
    placeholderData: keepPreviousData,
  })
  return {
    ...filter,
    query,
    setPage,
    onChange: (next: { text: string; status: ProfileStatus }) => {
      setFilter(next)
      setPage(0)
    },
  }
}
