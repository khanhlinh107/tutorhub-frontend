import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { authApi } from '../../features/auth/api'
import { useLinkToken } from '../../lib/useLinkToken'
import { InvalidLink } from './InvalidLink'

/** Needs a click on purpose: mail scanners open links and would use up the one-time token. */
export function VerifyEmailPage() {
  const token = useLinkToken()
  const verify = useMutation({ mutationFn: authApi.verifyEmail })

  if (!token) return <InvalidLink>Hãy mở lại liên kết trong email xác minh.</InvalidLink>
  if (verify.isSuccess) {
    return (
      <section className="card card-narrow" role="status">
        <h1>Đã xác minh email</h1>
        <p>Tài khoản của bạn đã sẵn sàng.</p>
        <Link to="/login" className="btn">
          Đăng nhập
        </Link>
      </section>
    )
  }
  return (
    <section className="card card-narrow">
      <h1>Xác minh email</h1>
      <p>Bấm nút bên dưới để kích hoạt tài khoản TutorHub.</p>
      <ErrorAlert error={verify.error} />
      <button type="button" className="btn" disabled={verify.isPending} onClick={() => verify.mutate(token)}>
        {verify.isPending ? 'Đang xác minh…' : 'Xác minh email'}
      </button>
      {verify.isError && (
        <p className="form-links">
          <Link to="/login">Đăng nhập để nhận liên kết mới</Link>
        </p>
      )}
    </section>
  )
}
