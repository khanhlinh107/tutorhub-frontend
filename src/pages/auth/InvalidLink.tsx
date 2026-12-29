import { Link } from 'react-router-dom'

export function InvalidLink({ children }: { children: string }) {
  return (
    <section className="card card-narrow" role="alert">
      <h1>Liên kết không dùng được</h1>
      <p>{children}</p>
      <Link to="/login" className="btn">
        Tới trang đăng nhập
      </Link>
    </section>
  )
}
