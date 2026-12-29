import { useHealth } from '../features/health/useHealth'
import { getErrorMessage } from '../lib/api/client'

/** For developers and support: shows whether the frontend can reach the backend. */
export function StatusPage() {
  const { data, isPending, isError, error, refetch, isFetching } = useHealth()

  return (
    <section className="card">
      <h1>Trạng thái hệ thống</h1>
      <div className="status-row" role="status" aria-live="polite">
        <span>Máy chủ:</span>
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
