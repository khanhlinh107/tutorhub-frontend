import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import type { Role } from './api'
import { useAuth } from './authContext'

function SessionStatus() {
  const { status, retry } = useAuth()
  if (status === 'offline') {
    return (
      <section className="card" role="alert">
        <h1>Không kết nối được tới máy chủ</h1>
        <p className="muted">Hãy kiểm tra mạng rồi thử lại. Bạn chưa bị đăng xuất.</p>
        <button type="button" className="btn" onClick={retry}>
          Thử lại
        </button>
      </section>
    )
  }
  return (
    <p className="muted" role="status">
      Đang tải…
    </p>
  )
}

/** The backend enforces permissions; this only avoids showing screens the user cannot use. */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { status, me } = useAuth()
  const location = useLocation()
  const context = useOutletContext()
  if (status === 'loading' || status === 'offline') return <SessionStatus />
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(me.role)) return <Navigate to="/" replace />
  return <Outlet context={context} />
}

export function GuestOnly() {
  const { status, me } = useAuth()
  const location = useLocation()
  if (status === 'loading' || status === 'offline') return <SessionStatus />
  if (me) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />
  return <Outlet />
}
