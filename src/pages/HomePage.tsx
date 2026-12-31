import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { QueryState } from '../components/QueryState'
import { MODEL_LABELS, PLAN_LABELS, ROLE_LABELS } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'
import { TodayLessons } from '../features/attendance/TodayLessons'
import { WaitingWork } from '../features/assignments/WaitingWork'
import { gradesWork, organizationApi } from '../features/organization/api'
import { myStudents } from '../features/portal/api'
import { StudentHome } from '../features/portal/StudentHome'
import { pendingRegistrations } from '../features/registrations/api'
import { StudentRow } from '../features/students/StudentRow'
import { formatDate } from '../lib/form'

const usage = (used: number | undefined, limit: number | null) =>
  `${used ?? '…'}${limit === null ? ' (không giới hạn)' : `/${limit}`}`

export function HomePage() {
  const { me } = useAuth()
  const details = useQuery({
    queryKey: ['organization'],
    queryFn: organizationApi.get,
    enabled: me?.role === 'OWNER',
    staleTime: 0, // the counts change on other pages
  })
  const pending = useQuery({ ...pendingRegistrations, enabled: me?.role === 'OWNER' })
  if (!me) return null
  if (me.role === 'STUDENT') return <StudentHome me={me} />
  const { organization } = me

  return (
    <>
      <h1>Xin chào, {me.fullName}</h1>
      {(me.role === 'OWNER' || me.role === 'TEACHER') && <TodayLessons />}
      {gradesWork(me) && <WaitingWork />}
      {organization && (
        <section className="card">
          <h2>{organization.name}</h2>
          <dl className="facts">
            <div>
              <dt>Vai trò của bạn</dt>
              <dd>{ROLE_LABELS[me.role]}</dd>
            </div>
            <div>
              <dt>Mô hình</dt>
              <dd>{MODEL_LABELS[organization.model]}</dd>
            </div>
            {me.role === 'OWNER' && (
              <>
                <div>
                  <dt>Gói cước</dt>
                  <dd>
                    {PLAN_LABELS[organization.plan.code]}
                    {organization.plan.endsAt && ` (đến ${formatDate(organization.plan.endsAt)})`}
                  </dd>
                </div>
                <div>
                  <dt>Lớp chưa đóng</dt>
                  <dd>{usage(details.data?.usage.classes, organization.plan.maxClasses)}</dd>
                </div>
                <div>
                  <dt>Học sinh</dt>
                  <dd>{usage(details.data?.usage.students, organization.plan.maxStudents)}</dd>
                </div>
                <div>
                  <dt>Đơn chờ duyệt</dt>
                  <dd>
                    <Link to="/registrations">{pending.data ?? '…'}</Link>
                  </dd>
                </div>
              </>
            )}
          </dl>
        </section>
      )}
      {me.role === 'PARENT' && <Children />}
    </>
  )
}

function Children() {
  return (
    <section className="card">
      <h2>Con của bạn</h2>
      <QueryState query={useQuery(myStudents)} empty="Chưa có hồ sơ nào được liên kết. Hãy liên hệ lớp học.">
        {(items) => (
          <ul className="list">
            {items.map((student) => (
              <li key={student.id}>
                <StudentRow student={student} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </section>
  )
}
