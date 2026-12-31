import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { useAuth } from '../../features/auth/authContext'
import { CLASS_STATUS_LABELS, classApi } from '../../features/classes/api'
import { SizeBadge } from '../../features/classes/SizeBadge'
import { hueOf } from '../../features/schedule/hue'

/** The owner manages the class; an assigned teacher sees the same data but not the settings. */
export function ClassLayout() {
  const { id = '' } = useParams()
  const { me } = useAuth()
  const query = useQuery({ queryKey: ['class', id], queryFn: () => classApi.get(id) })

  if (query.isPending) {
    return (
      <p className="muted" role="status">
        Đang tải…
      </p>
    )
  }
  const back = (
    <p>
      <Link to="/classes">← Danh sách lớp</Link>
    </p>
  )
  if (query.isError) {
    return (
      <section className="card">
        <h1>Không mở được lớp</h1>
        <ErrorAlert error={query.error} />
        {back}
      </section>
    )
  }
  const item = query.data
  const tabs = [
    { to: '.', label: 'Học sinh' },
    { to: 'schedule', label: 'Lịch học' },
    { to: 'attendance', label: 'Chuyên cần' },
    ...(me?.role === 'OWNER' ? [{ to: 'settings', label: 'Thiết lập' }] : []),
  ]
  return (
    <>
      {back}
      <h1 className={hueOf(item.subject)}>
        <span className="dot" />
        {item.name}
      </h1>
      <div className="status-row">
        <span className={`badge ${item.status === 'ACTIVE' ? 'badge-ok' : ''}`}>{CLASS_STATUS_LABELS[item.status]}</span>
        <SizeBadge item={item} />
        <span className="muted">
          {[item.subject, ...item.teachers.map((teacher) => teacher.fullName)].join(' · ')}
        </span>
      </div>
      <nav className="tabs" aria-label="Phần của lớp">
        {tabs.map(({ to, label }) => (
          <NavLink key={to} to={to} end>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet context={item} />
    </>
  )
}
