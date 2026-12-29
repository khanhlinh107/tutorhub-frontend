import { useMutation } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { admissionsApi } from '../features/registrations/api'
import { useLinkToken } from '../lib/useLinkToken'

/** Opened from the email. The click proves that a person, not a mail scanner, confirms the request. */
export function EnrollVerifyPage() {
  const { slug = '' } = useParams()
  const token = useLinkToken()
  const verify = useMutation({ mutationFn: admissionsApi.verify })
  const again = <Link to={`/enroll/${slug}`}>Về trang đăng ký</Link>

  if (!token) {
    return (
      <section className="card card-narrow" role="alert">
        <h1>Liên kết không dùng được</h1>
        <p>Hãy mở lại liên kết trong email xác nhận đăng ký.</p>
        {again}
      </section>
    )
  }
  if (verify.isSuccess) {
    const { studentName, className, organizationName } = verify.data
    return (
      <section className="card card-narrow" role="status">
        <h1>Đã gửi đăng ký</h1>
        <p>
          {organizationName} đã nhận đăng ký lớp <strong>{className}</strong> cho <strong>{studentName}</strong>. Kết quả
          sẽ được gửi qua email.
        </p>
        {again}
      </section>
    )
  }
  return (
    <section className="card card-narrow">
      <h1>Xác nhận đăng ký học</h1>
      <p>Bấm nút bên dưới để gửi đăng ký tới lớp học.</p>
      <ErrorAlert error={verify.error} />
      <button
        type="button"
        className="btn"
        disabled={verify.isPending}
        onClick={() => verify.mutate({ slug, token })}
      >
        {verify.isPending ? 'Đang gửi…' : 'Xác nhận đăng ký'}
      </button>
      {verify.isError && <p className="form-links">{again}</p>}
    </section>
  )
}
