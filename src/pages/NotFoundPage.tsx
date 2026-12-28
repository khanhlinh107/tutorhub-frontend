import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="card">
      <h1>404 · Không tìm thấy trang</h1>
      <p className="muted">Đường dẫn bạn mở không tồn tại.</p>
      <Link to="/" className="btn">
        Về trang chủ
      </Link>
    </section>
  )
}
