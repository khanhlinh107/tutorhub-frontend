import { Link } from 'react-router-dom'
import { MODEL_LABELS, PLAN_LABELS, ROLE_LABELS } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'
import { hasCenterFeatures } from '../features/organization/api'
import { formatDate } from '../lib/form'

const limit = (value: number | null) => (value === null ? 'Không giới hạn' : `Tối đa ${value}`)

export function HomePage() {
  const { me } = useAuth()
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
                  <dt>Số lớp</dt>
                  <dd>{limit(organization.plan.maxClasses)}</dd>
                </div>
                <div>
                  <dt>Số học sinh</dt>
                  <dd>{limit(organization.plan.maxStudents)}</dd>
                </div>
              </>
            )}
          </dl>
          {me.role === 'OWNER' && (
            <div className="actions">
              <Link to="/organization" className="btn">
                Thiết lập đơn vị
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
    </>
  )
}
