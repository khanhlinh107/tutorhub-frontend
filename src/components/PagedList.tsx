import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Page } from '../lib/paging'
import { Pager } from './Pager'
import { Loaded } from './QueryState'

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
  return (
    <Loaded query={query}>
      {({ items, page, size, total }) => (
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
      )}
    </Loaded>
  )
}
