import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { Tabs } from '../../components/Tabs'
import { useAuth } from '../../features/auth/authContext'
import { CLASS_STATUS_LABELS, classApi } from '../../features/classes/api'
import { SizeBadge } from '../../features/classes/SizeBadge'
import { hueOf } from '../../features/schedule/hue'
import { currentFees } from '../../features/tuition/api'
import { feeText } from '../../features/tuition/describe'

/** The owner manages the class; an assigned teacher sees the same data but not the settings. */
export function ClassLayout() {
  const { id = '' } = useParams()
  const { me } = useAuth()
  const isOwner = me?.role === 'OWNER'
  const query = useQuery({ queryKey: ['class', id], queryFn: () => classApi.get(id) })
  const fee = useQuery({ ...currentFees, enabled: isOwner }).data?.find(({ classId }) => classId === id)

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
  if (query.isLoadingError) {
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
    { to: 'assignments', label: 'Bài tập' },
    { to: 'materials', label: 'Tài liệu' },
    ...(isOwner
      ? [
          { to: 'tuition', label: 'Học phí' },
          { to: 'settings', label: 'Thiết lập' },
        ]
      : []),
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
          {[item.subject, ...item.teachers.map((teacher) => teacher.fullName), fee && feeText(fee)]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      <Tabs label="Phần của lớp">
        {tabs.map(({ to, label }) => (
          <NavLink key={to} to={to} end>
            {label}
          </NavLink>
        ))}
      </Tabs>
      <Outlet context={item} />
    </>
  )
}
