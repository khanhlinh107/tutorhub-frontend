import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { QueryState } from '../components/QueryState'
import { MODEL_LABELS, PLAN_LABELS, ROLE_LABELS } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'
import { hasCenterFeatures, organizationApi } from '../features/organization/api'
import { registrationApi } from '../features/registrations/api'
import { studentApi } from '../features/students/api'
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
  const pending = useQuery({
    queryKey: ['registrations', 'count'],
    queryFn: () => registrationApi.list({ status: 'PENDING', page: 0, size: 1 }),
    enabled: me?.role === 'OWNER',
    staleTime: 0,
  })
  if (!me) return null
  const { organization } = me

  return (
    <>
      <h1>Xin chào, {me.fullName}</h1>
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
                    <Link to="/registrations">{pending.data?.total ?? '…'}</Link>
                  </dd>
                </div>
              </>
            )}
          </dl>
          {me.role === 'OWNER' && (
            <div className="actions">
              <Link to="/classes" className="btn">
                Lớp học
              </Link>
              <Link to="/students" className="btn btn-secondary">
                Học sinh
              </Link>
              {hasCenterFeatures(organization) && (
                <>
                  <Link to="/teachers" className="btn btn-secondary">
                    Giáo viên
                  </Link>
                  <Link to="/rooms" className="btn btn-secondary">
                    Phòng học
                  </Link>
                </>
              )}
            </div>
          )}
        </section>
      )}
      {(me.role === 'PARENT' || me.role === 'STUDENT') && <MyStudents isParent={me.role === 'PARENT'} />}
    </>
  )
}

/** The backend returns only linked children, or the student's own profile. */
function MyStudents({ isParent }: { isParent: boolean }) {
  const query = useQuery({
    queryKey: ['students', 'mine'],
    queryFn: () => studentApi.search({ page: 0, size: 100 }),
    select: (page) => page.items,
  })
  return (
    <section className="card">
      <h2>{isParent ? 'Con của bạn' : 'Hồ sơ của bạn'}</h2>
      <QueryState query={query} empty="Chưa có hồ sơ nào được liên kết. Hãy liên hệ lớp học.">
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
