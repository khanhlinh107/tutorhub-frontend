import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { useAuth } from '../features/auth/authContext'
import { SignOutButton } from '../layouts/AccountControls'
import { menuFor } from '../layouts/menu'
import { MenuCount } from '../layouts/MenuCount'
import { useMenuCounts } from '../layouts/useMenuCounts'

/** What does not fit in the bottom bar of a phone, plus the account. */
export function MorePage() {
  const { me } = useAuth()
  const counts = useMenuCounts(me)
  if (!me) return null
  return (
    <>
      <h1>Thêm</h1>
      {menuFor(me)
        .map(({ title, items }) => ({ title, items: items.filter((item) => !item.tab) }))
        .filter(({ items }) => items.length > 0)
        .map(({ title, items }) => (
          <section key={title} className="more-group">
            <h2 className="muted">{title}</h2>
            <ul className="card list">
              {items.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    <MenuCount count={counts[item.to]} />
                    <Icon name="right" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      <section className="more-group">
        <h2 className="muted">Tài khoản</h2>
        <div className="card">
          <div className="person">
            <Avatar name={me.fullName} />
            <div>
              <strong>{me.fullName}</strong>
              <small className="muted">{me.email}</small>
            </div>
          </div>
          <SignOutButton />
        </div>
      </section>
    </>
  )
}
