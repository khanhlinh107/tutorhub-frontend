import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { Loaded } from '../../components/QueryState'
import { FilterTab, Tabs } from '../../components/Tabs'
import { formatScore } from '../../features/assignments/describe'
import { studentAssignments, type StudentAssignment, type WorkState } from '../../features/portal/api'
import { noteOf, WORK_STATES } from '../../features/portal/describe'
import { useMyStudent } from '../../features/portal/useMyStudent'
import { formatMoment } from '../../lib/dates'

const TABS: { value: string | null; label: string; states?: WorkState[]; empty: string }[] = [
  { value: null, label: 'Tất cả', empty: 'Chưa có bài tập nào.' },
  { value: 'todo', label: 'Cần nộp', states: ['TODO'], empty: 'Không có bài nào cần nộp.' },
  { value: 'done', label: 'Đã nộp', states: ['SUBMITTED', 'GRADED'], empty: 'Em chưa nộp bài nào.' },
]

export function MyHomeworkPage() {
  const { id } = useMyStudent()
  const query = useQuery(studentAssignments(id))
  const asked = useSearchParams()[0].get('show')
  const tab = TABS.find(({ value }) => value === asked) ?? TABS[0]
  const inTab = (items: StudentAssignment[], states?: WorkState[]) =>
    items.filter(({ state }) => !states || states.includes(state))
  return (
    <>
      <PageHeader title="Bài tập" />
      <Loaded query={query}>
        {(all) => {
          const items = inTab(all, tab.states)
          return (
            <>
              <Tabs label="Bài tập nào">
                {TABS.map(({ value, label, states }) => (
                  <FilterTab key={label} to={value ? `?show=${value}` : '/my/homework'} active={value === tab.value}>
                    {label}
                    {states && ` (${inTab(all, states).length})`}
                  </FilterTab>
                ))}
              </Tabs>
              {items.length === 0 ? <p className="card muted">{tab.empty}</p> : <Table items={items} />}
            </>
          )
        }}
      </Loaded>
    </>
  )
}

function Table({ items }: { items: StudentAssignment[] }) {
  return (
    <div className="card row-table homework-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Bài tập</th>
            <th scope="col">Hạn nộp</th>
            <th scope="col">Tình trạng</th>
            <th scope="col" className="number">
              Điểm
            </th>
            <th scope="col">
              <span className="visually-hidden">Mở</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { label, badge, action } = WORK_STATES[item.state]
            return (
              <tr key={item.id}>
                <th scope="row">
                  <Link to={`/my/homework/${item.id}`}>{item.title}</Link>
                  <small className="muted">{noteOf(item)}</small>
                </th>
                <td className="cell-due">
                  <span className="phone-only">Hạn </span>
                  {formatMoment(item.dueAt)}
                  {item.state === 'TODO' && item.overdue && <small className="overdue">Đã quá hạn, vẫn nộp được</small>}
                </td>
                <td className="cell-state">
                  <span className={`badge ${badge}`}>{label}</span>
                </td>
                <td className={`number cell-score ${item.score === null ? 'wide-only' : ''}`}>
                  {item.score === null ? (
                    '—'
                  ) : (
                    <>
                      <span className="phone-only">Điểm </span>
                      <strong>{formatScore(item.score)}</strong>
                    </>
                  )}
                </td>
                <td className="number cell-action">
                  <Link
                    className={`btn btn-small ${item.state === 'TODO' ? '' : 'btn-secondary'}`}
                    to={`/my/homework/${item.id}`}
                    aria-label={`${action}: ${item.title}`}
                  >
                    {action}
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
