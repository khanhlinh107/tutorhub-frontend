import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorAlert } from './Alert'

/** Loading and error states of one request. */
export function Loaded<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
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
  return children(query.data)
}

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
  return (
    <Loaded query={query}>
      {(items) => (items.length === 0 ? <p className="muted">{empty}</p> : children(items))}
    </Loaded>
  )
}
