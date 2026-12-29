import { useMutation } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { ROLE_LABELS, type Me } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'
import { hasCenterFeatures } from '../features/organization/api'

export function AppLayout() {
  const { me } = useAuth()
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          TutorHub
        </Link>
        {me ? <UserMenu me={me} /> : <span className="brand-tag">Quản lý lớp học & trung tâm</span>}
      </header>
      <main className="app-main">
        {/* A new organization or account starts with fresh screens and forms. */}
        <Outlet key={me?.membershipId ?? me?.id} />
      </main>
      <footer className="app-footer">TutorHub MVP · v0.4.0</footer>
    </div>
  )
}

function menuFor(me: Me): { to: string; label: string }[] {
  if (me.role === 'SUPER_ADMIN') return [{ to: '/admin/organizations', label: 'Các đơn vị' }]
  if (me.role !== 'OWNER' && me.role !== 'TEACHER') return []
  const shared = [
    { to: '/classes', label: 'Lớp học' },
    { to: '/students', label: 'Học sinh' },
  ]
  if (me.role === 'TEACHER') return shared
  return [
    ...shared,
    { to: '/registrations', label: 'Tuyển sinh' },
    { to: '/guardians', label: 'Phụ huynh' },
    ...(hasCenterFeatures(me.organization)
      ? [
          { to: '/teachers', label: 'Giáo viên' },
          { to: '/rooms', label: 'Phòng học' },
        ]
      : []),
    { to: '/organization', label: 'Đơn vị' },
  ]
}

function UserMenu({ me }: { me: Me }) {
  const { logout, switchOrganization } = useAuth()
  const navigate = useNavigate()
  const signOut = useMutation({ mutationFn: logout })
  const switchTo = useMutation({
    mutationFn: async (membershipId: string) => {
      await switchOrganization(membershipId)
      await navigate('/')
    },
  })

  return (
    <>
      <nav aria-label="Menu chính" className="app-nav">
        <NavLink to="/" end>
          Tổng quan
        </NavLink>
        {menuFor(me).map((item) => (
          <NavLink key={item.to} to={item.to}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="app-user">
        {me.memberships.length > 1 && (
          <select
            aria-label="Đơn vị đang làm việc"
            value={me.membershipId ?? ''}
            disabled={switchTo.isPending}
            onChange={(event) => switchTo.mutate(event.target.value)}
          >
            {me.memberships.map((membership) => (
              <option key={membership.id} value={membership.id}>
                {membership.organizationName} · {ROLE_LABELS[membership.role]}
              </option>
            ))}
          </select>
        )}
        <span className="muted">{me.email}</span>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          Đăng xuất
        </button>
      </div>
      <ErrorAlert error={switchTo.error ?? signOut.error} />
    </>
  )
}
