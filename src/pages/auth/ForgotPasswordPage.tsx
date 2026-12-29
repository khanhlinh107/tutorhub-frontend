import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert, SuccessAlert } from '../../components/Alert'
import { Field } from '../../components/Field'
import { authApi } from '../../features/auth/api'
import { readForm } from '../../lib/form'

export function ForgotPasswordPage() {
  const submit = useMutation({ mutationFn: authApi.forgotPassword })
  return (
    <section className="card card-narrow">
      <h1>Quên mật khẩu</h1>
      <p className="muted">Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>
      <form onSubmit={(event) => submit.mutate(readForm(event).email)}>
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <ErrorAlert error={submit.error} />
        {submit.isSuccess && (
          <SuccessAlert>Nếu email này có tài khoản, bạn sẽ nhận được liên kết có hiệu lực 30 phút.</SuccessAlert>
        )}
        <button type="submit" className="btn btn-block" disabled={submit.isPending}>
          {submit.isPending ? 'Đang gửi…' : 'Gửi liên kết'}
        </button>
      </form>
      <p className="form-links">
        <Link to="/login">Quay lại đăng nhập</Link>
      </p>
    </section>
  )
}
