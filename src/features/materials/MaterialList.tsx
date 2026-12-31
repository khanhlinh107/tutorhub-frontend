import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Field } from '../../components/Field'
import { Icon } from '../../components/Icon'
import { Pager } from '../../components/Pager'
import { Loaded } from '../../components/QueryState'
import { formatDate } from '../../lib/form'
import { useDebounced } from '../../lib/useDebounced'
import { useFilters } from '../../lib/useFilters'
import { describeFile } from '../files/describe'
import { DownloadButton } from '../files/DownloadButton'
import { hueOf } from '../schedule/hue'
import { materialApi, type Material } from './api'

/** Materials with a search. Teachers and students see the same list; `actions` adds what only teachers can do. */
export function MaterialList({
  studentId,
  classId,
  classFilter,
  empty,
  actions,
}: {
  studentId?: string
  classId?: string
  /** Shown when the list can hold materials of several classes. */
  classFilter?: (value: string, onChange: (value: string) => void) => ReactNode
  empty: string
  actions?: (material: Material) => ReactNode
}) {
  const { params, page, set } = useFilters()
  const filter = {
    studentId,
    classId: classId ?? params.get('class') ?? undefined,
    q: useDebounced(params.get('q')?.trim() || undefined),
    page,
  }
  const query = useQuery({
    queryKey: ['materials', filter],
    queryFn: () => materialApi.list(filter),
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <form role="search" className="inline-form filters list-filter" onSubmit={(event) => event.preventDefault()}>
        <Field
          label="Tìm tài liệu"
          type="search"
          maxLength={120}
          placeholder="Tên hoặc mô tả"
          value={params.get('q') ?? ''}
          onChange={(event) => set({ q: event.target.value })}
        />
        {classFilter?.(params.get('class') ?? '', (value) => set({ class: value }))}
      </form>
      <Loaded query={query}>
        {({ items, size, total, page: shown }) => (
          <>
            {items.length === 0 ? (
              <p className="card muted">{filter.q ? 'Không có tài liệu nào phù hợp.' : empty}</p>
            ) : (
              <Table items={items} hideClass={classId !== undefined} actions={actions} />
            )}
            <Pager
              page={shown}
              size={size}
              total={total}
              onChange={(next) => set({ page: next ? String(next) : '' })}
            />
          </>
        )}
      </Loaded>
    </>
  )
}

function Table({
  items,
  hideClass,
  actions,
}: {
  items: Material[]
  hideClass: boolean
  actions?: (material: Material) => ReactNode
}) {
  return (
    <div className="card row-table material-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Tài liệu</th>
            {!hideClass && <th scope="col">Lớp</th>}
            <th scope="col">Loại và cỡ</th>
            <th scope="col">Người đăng</th>
            <th scope="col">Ngày đăng</th>
            <th scope="col">
              <span className="visually-hidden">Tệp</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((material) => (
            <tr key={material.id}>
              <th scope="row">
                <span className="file">
                  <Icon name="file" />
                  <span>
                    {material.title}
                    {material.description && <small className="muted">{material.description}</small>}
                  </span>
                </span>
              </th>
              {!hideClass && (
                <td className={hueOf(material.subject)}>
                  <span className="dot" />
                  {material.className}
                </td>
              )}
              <td>{describeFile(material.file)}</td>
              <td>{material.addedBy}</td>
              <td>{formatDate(material.addedAt)}</td>
              <td className="cell-action">
                <div className="actions">
                  <DownloadButton file={material.file} />
                  {actions?.(material)}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
