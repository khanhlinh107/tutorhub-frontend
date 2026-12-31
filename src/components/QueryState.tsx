import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorAlert } from './Alert'

/**
 * Loading and error states of one request. What was loaded before stays when loading it again fails: on a bad
 * connection an error in its place would take a half-filled form with it.
 */
export function Loaded<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data)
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
  return (
    <p className="muted" role="status">
      Đang tải…
    </p>
  )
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
