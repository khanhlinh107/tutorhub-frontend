import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Pager } from '../../components/Pager'
import { Loaded } from '../../components/QueryState'
import { FilterTab, Tabs } from '../../components/Tabs'
import { formatMoment } from '../../lib/dates'
import { useFilters } from '../../lib/useFilters'
import { ClassFilter } from '../classes/ClassSelect'
import { hueOf } from '../schedule/hue'
import { assignmentApi, type AssignmentList as Assignments, type AssignmentRow, type AssignmentStatus } from './api'
import { ASSIGNMENT_TABS, stateOf } from './describe'

const COUNTS = { PUBLISHED: 'published', DRAFT: 'drafts', CLOSED: 'closed' } as const

/** Assignments of one class or of all classes the user works with. */
export function AssignmentList({ classId }: { classId?: string }) {
  const { params, page, withParams, set } = useFilters()
  const tab = ASSIGNMENT_TABS.find(({ status }) => status === params.get('status')) ?? ASSIGNMENT_TABS[0]
  const filter = { status: tab.status, classId: classId ?? params.get('class') ?? undefined, page }
  const query = useQuery({
    queryKey: ['assignments', 'list', filter],
    queryFn: () => assignmentApi.list(filter),
    placeholderData: keepPreviousData,
    staleTime: 0, // students hand in work at any time
  })
  return (
    <>
      {!classId && (
        <form className="inline-form filters list-filter" onSubmit={(event) => event.preventDefault()}>
          <ClassFilter value={params.get('class') ?? ''} onChange={(value) => set({ class: value })} />
        </form>
      )}
      <Loaded query={query}>
        {(data) => (
          <>
            <Tabs label="Tình trạng bài tập">
              {ASSIGNMENT_TABS.map(({ status, label }, index) => (
                <FilterTab
                  key={status}
                  to={`?${withParams({ status: index === 0 ? '' : status })}`}
                  active={status === tab.status}
                >
                  {label} ({data[COUNTS[status]]})
                </FilterTab>
              ))}
            </Tabs>
            <Table data={data} status={tab.status} empty={tab.empty} hideClass={classId !== undefined} />
            <Pager
              page={data.page}
              size={data.size}
              total={data.total}
              onChange={(next) => set({ page: next ? String(next) : '' })}
            />
          </>
        )}
      </Loaded>
    </>
  )
}

function Table({
  data: { items },
  status,
  empty,
  hideClass,
}: {
  data: Assignments
  status: AssignmentStatus
  empty: string
  hideClass: boolean
}) {
  if (items.length === 0) return <p className="card muted">{empty}</p>
  const isDraft = status === 'DRAFT'
  return (
    <>
      <div className="card row-table assignment-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Bài tập</th>
              {!hideClass && <th scope="col">Lớp</th>}
              <th scope="col">Hạn nộp</th>
              {!isDraft && (
                <>
                  <th scope="col" className="number">
                    Đã nộp
                  </th>
                  <th scope="col" className="number">
                    Chờ chấm
                  </th>
                </>
              )}
              <th scope="col">Tình trạng</th>
              <th scope="col">
                <span className="visually-hidden">Mở</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <Row key={item.id} item={item} hideClass={hideClass} />
            ))}
          </tbody>
        </table>
      </div>
      {items.some((item) => item.status === 'PUBLISHED' && item.overdue) && (
        <p className="muted">Bài đã quá hạn vẫn nhận bài nộp muộn cho tới khi bạn đóng.</p>
      )}
    </>
  )
}

function Row({ item, hideClass }: { item: AssignmentRow; hideClass: boolean }) {
  const { label, badge } = stateOf(item)
  const isDraft = item.status === 'DRAFT'
  const to = `/assignments/${item.id}${isDraft ? '/edit' : ''}`
  const action = isDraft ? 'Sửa' : item.ungraded > 0 ? 'Chấm bài' : 'Mở'
  return (
    <tr>
      <th scope="row">
        <Link to={to}>{item.title}</Link>
        <small className="muted">
          Thang điểm {item.maxScore}
          {item.files > 0 && ` · ${item.files} tệp đính kèm`}
        </small>
      </th>
      {!hideClass && (
        <td className={`cell-class ${hueOf(item.subject)}`}>
          <span className="dot" />
          {item.className}
        </td>
      )}
      <td className="cell-due">
        <span className="phone-only">Hạn </span>
        {formatMoment(item.dueAt)}
      </td>
      {!isDraft && (
        <>
          <td className="number cell-count">
            <span className="phone-only">Đã nộp </span>
            {item.submitted}/{item.expected}
          </td>
          <td className="number cell-count">
            <span className="phone-only">Chờ chấm </span>
            {item.ungraded}
          </td>
        </>
      )}
      <td className="cell-state">
        <span className={`badge ${badge}`}>{label}</span>
      </td>
      <td className="number cell-action">
        <Link className="btn btn-secondary btn-small" to={to} aria-label={`${action}: ${item.title}`}>
          {action}
        </Link>
      </td>
    </tr>
  )
}
