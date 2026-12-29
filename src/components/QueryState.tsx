import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorAlert } from './Alert'

/** Loading, error and empty states shared by every list. */
export function QueryState<T>({
  query,
  empty,
  children,
}: {
  query: UseQueryResult<T[]>
  empty: string
  children: (items: T[]) => ReactNode
}) {
  if (query.isPending) {
    return (
      <p className="muted" role="status">
        Đang tải…
      </p>
    )
  }
  if (query.isError) {
    return (
      <>
        <ErrorAlert error={query.error} />
        <button type="button" className="btn btn-secondary" onClick={() => query.refetch()}>
          Thử lại
        </button>
      </>
    )
  }
  return query.data.length === 0 ? <p className="muted">{empty}</p> : children(query.data)
}
