import { Link, Outlet } from 'react-router-dom'

export function AppLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          TutorHub
        </Link>
        <span className="brand-tag">Quản lý lớp học & trung tâm</span>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">TutorHub MVP · v0.1.0</footer>
    </div>
  )
}
