import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Page } from '../lib/paging'
import { ErrorAlert } from './Alert'
import { Pager } from './Pager'

/** Loading, error, empty and page controls for a list that the server returns page by page. */
export function PagedList<T extends { id: string }>({
  query,
  empty,
  onPage,
  children,
}: {
  query: UseQueryResult<Page<T>>
  empty: string
  onPage: (page: number) => void
  children: (item: T) => ReactNode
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
  const { items, page, size, total } = query.data
  return (
    <>
      {items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="list">
          {items.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      )}
      <Pager page={page} size={size} total={total} onChange={onPage} />
    </>
  )
}
