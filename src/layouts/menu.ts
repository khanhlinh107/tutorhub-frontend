import type { IconName } from '../components/Icon'
import type { Me } from '../features/auth/api'
import { hasCenterFeatures } from '../features/organization/api'

export interface MenuItem {
  to: string
  label: string
  /** For the bottom bar of a phone, when the label is too long for it. */
  shortLabel?: string
  icon: IconName
  /** Shown in the bottom bar of a phone; the other items are on the "Thêm" page. */
  tab?: boolean
}

export interface MenuGroup {
  title?: string
  items: MenuItem[]
}

const HOME: MenuItem = { to: '/', label: 'Tổng quan', icon: 'dashboard', tab: true }

/** Only screens the role may open. The backend enforces the same rules. */
export function menuFor({ role, organization }: Me): MenuGroup[] {
  if (role === 'SUPER_ADMIN') {
    return [{ items: [HOME, { to: '/admin/organizations', label: 'Các đơn vị', icon: 'organizations', tab: true }] }]
  }
  if (role === 'STUDENT') {
    return [
      {
        items: [
          { ...HOME, label: 'Hôm nay' },
          { to: '/my/schedule', label: 'Lịch học', icon: 'calendar', tab: true },
          { to: '/my/homework', label: 'Bài tập', icon: 'homework', tab: true },
          { to: '/my/materials', label: 'Tài liệu', icon: 'folder', tab: true },
        ],
      },
    ]
  }
  if (role !== 'OWNER' && role !== 'TEACHER') return [{ items: [HOME] }]
  const isOwner = role === 'OWNER'
  const groups: MenuGroup[] = [
    { items: [HOME] },
    {
      title: 'Giảng dạy',
      items: [
        { to: '/classes', label: 'Lớp học', icon: 'school', tab: !isOwner },
        { to: '/schedule', label: 'Lịch học', icon: 'calendar', tab: true },
        { to: '/attendance', label: 'Điểm danh', icon: 'check' },
        { to: '/assignments', label: 'Bài tập', icon: 'homework', tab: !isOwner },
        { to: '/materials', label: 'Tài liệu', icon: 'folder' },
      ],
    },
    { title: 'Con người', items: [{ to: '/students', label: 'Học sinh', icon: 'students', tab: isOwner }] },
  ]
  if (!isOwner) return groups
  groups[2].items.push(
    { to: '/guardians', label: 'Phụ huynh', icon: 'guardians' },
    { to: '/registrations', label: 'Tuyển sinh', icon: 'inbox' },
  )
  if (hasCenterFeatures(organization)) {
    groups[2].items.push(
      { to: '/teachers', label: 'Giáo viên', icon: 'teachers' },
      { to: '/rooms', label: 'Phòng học', icon: 'room' },
    )
  }
  groups.push({
    title: 'Học phí',
    items: [
      { to: '/invoices', label: 'Phiếu học phí', shortLabel: 'Học phí', icon: 'receipt', tab: true },
      { to: '/payments', label: 'Thanh toán', icon: 'wallet' },
    ],
  })
  groups.push({ title: 'Quản lý', items: [{ to: '/organization', label: 'Đơn vị và gói', icon: 'settings' }] })
  return groups
}
