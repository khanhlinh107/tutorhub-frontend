import { useHealth } from '../features/health/useHealth'
import { getErrorMessage } from '../lib/api/client'

export function HomePage() {
  const { data, isPending, isError, error, refetch, isFetching } = useHealth()

  return (
    <section className="card">
      <h1>Chào mừng đến TutorHub</h1>
      <p className="muted">
        Khung dự án frontend (React + TypeScript + Vite). Các màn hình nghiệp vụ sẽ được bổ sung theo kế hoạch.
      </p>

      <div className="status-row" role="status" aria-live="polite">
        <span>Trạng thái backend:</span>
        {isPending && <span className="badge">Đang kiểm tra…</span>}
        {isError && <span className="badge badge-error">Lỗi: {getErrorMessage(error)}</span>}
        {data && (
          <span className="badge badge-ok">
            {data.status} · {data.service}
          </span>
        )}
      </div>

      <button type="button" className="btn" onClick={() => refetch()} disabled={isFetching}>
        Kiểm tra lại
      </button>
    </section>
  )
}
