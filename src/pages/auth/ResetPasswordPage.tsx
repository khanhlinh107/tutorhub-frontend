import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { PasswordField } from '../../components/Field'
import { authApi } from '../../features/auth/api'
import { readForm } from '../../lib/form'
import { useLinkToken } from '../../lib/useLinkToken'
import { InvalidLink } from './InvalidLink'

export function ResetPasswordPage() {
  const token = useLinkToken()
  const submit = useMutation({ mutationFn: (password: string) => authApi.resetPassword(token!, password) })

  if (!token) return <InvalidLink>Hãy mở lại liên kết trong email đặt lại mật khẩu.</InvalidLink>
  if (submit.isSuccess) {
    return (
      <section className="card card-narrow" role="status">
        <h1>Đã đổi mật khẩu</h1>
        <p>Các phiên đăng nhập cũ đã bị đăng xuất.</p>
        <Link to="/login" className="btn">
          Đăng nhập
        </Link>
      </section>
    )
  }
  return (
    <section className="card card-narrow">
      <h1>Đặt mật khẩu mới</h1>
      <form onSubmit={(event) => submit.mutate(readForm(event).password)}>
        <PasswordField label="Mật khẩu mới" isNew />
        <ErrorAlert error={submit.error} />
        <button type="submit" className="btn btn-block" disabled={submit.isPending}>
          {submit.isPending ? 'Đang lưu…' : 'Đổi mật khẩu'}
        </button>
      </form>
      {submit.isError && (
        <p className="form-links">
          <Link to="/forgot-password">Yêu cầu liên kết mới</Link>
        </p>
      )}
    </section>
  )
}
