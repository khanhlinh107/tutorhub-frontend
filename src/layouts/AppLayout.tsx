import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, Outlet, ScrollRestoration, useNavigation } from 'react-router-dom'
import { version } from '../../package.json'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import type { Me } from '../features/auth/api'
import { useAuth } from '../features/auth/authContext'
import { pendingRegistrations } from '../features/registrations/api'
import { useIsPhone } from '../lib/useIsPhone'
import { OrganizationSwitch, SignOutButton } from './AccountControls'
import { menuFor, type MenuItem } from './menu'

export function AppLayout() {
  const { me } = useAuth()
  const isPhone = useIsPhone()
  const loading = useNavigation().state === 'loading'
  return (
    <div className={me ? 'shell' : 'public-shell'}>
      <ScrollRestoration />
      <a className="skip-link" href="#noi-dung">
        Tới nội dung chính
      </a>
      {!me ? (
        <header className="public-header">
          <Link to="/" className="brand">
            TutorHub
          </Link>
          <span className="muted">Quản lý lớp học & trung tâm</span>
        </header>
      ) : isPhone ? (
        <header className="phone-header">
          <OrganizationSwitch me={me} />
          <Link to="/more" aria-label="Tài khoản">
            <Avatar name={me.fullName} />
          </Link>
        </header>
      ) : (
        <Sidebar me={me} />
      )}
      <main id="noi-dung" className="app-main" tabIndex={-1} aria-busy={loading}>
        {/* A new organization or account starts with fresh screens and forms. */}
        <Outlet key={me?.membershipId ?? me?.id} />
      </main>
      {me && isPhone && <TabBar me={me} />}
      {!me && <footer className="public-footer">TutorHub MVP · v{version}</footer>}
    </div>
  )
}

function Sidebar({ me }: { me: Me }) {
  const waiting = useQuery({ ...pendingRegistrations, enabled: me.role === 'OWNER' })
  return (
    <aside className="sidebar">
      <Link to="/" className="brand">
        TutorHub
      </Link>
      <OrganizationSwitch me={me} />
      <nav aria-label="Menu chính">
        {menuFor(me).map(({ title, items }) => (
          <div key={title ?? ''} className="menu-group">
            {title && <small className="muted">{title}</small>}
            {items.map((item) => (
              <MenuLink key={item.to} item={item} count={item.to === '/registrations' ? waiting.data : 0} />
            ))}
          </div>
        ))}
      </nav>
      <div className="account">
        <Avatar name={me.fullName} />
        <div title={me.email}>
          <strong>{me.fullName}</strong>
          <SignOutButton />
        </div>
      </div>
    </aside>
  )
}

function MenuLink({ item, count }: { item: MenuItem; count?: number }) {
  return (
    <NavLink to={item.to} end={item.to === '/'}>
      <Icon name={item.icon} />
      <span>{item.label}</span>
      {!!count && <span className="badge badge-warn">{count}</span>}
    </NavLink>
  )
}

function TabBar({ me }: { me: Me }) {
  const tabs: MenuItem[] = menuFor(me)
    .flatMap((group) => group.items)
    .filter((item) => item.tab)
  return (
    <nav aria-label="Menu chính" className="tab-bar">
      {[...tabs, { to: '/more', label: 'Thêm', icon: 'more' } satisfies MenuItem].map((item) => (
        <MenuLink key={item.to} item={{ ...item, label: item.shortLabel ?? item.label }} />
      ))}
    </nav>
  )
}
