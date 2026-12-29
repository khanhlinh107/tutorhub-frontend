import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert, SuccessAlert } from '../../components/Alert'
import { Field, PasswordField } from '../../components/Field'
import { authApi } from '../../features/auth/api'
import { useAuth } from '../../features/auth/authContext'
import { getErrorCode } from '../../lib/api/client'
import { readForm } from '../../lib/form'

export function LoginPage() {
  const { login } = useAuth()
  const submit = useMutation({
    mutationFn: ({ email, password }: Record<string, string>) => login(email, password),
  })
  const resend = useMutation({ mutationFn: authApi.resendVerification })
  const unverifiedEmail = getErrorCode(submit.error) === 'EMAIL_NOT_VERIFIED' ? submit.variables?.email : undefined

  return (
    <section className="card card-narrow">
      <h1>Đăng nhập</h1>
      <form
        onSubmit={(event) => {
          resend.reset()
          submit.mutate(readForm(event))
        }}
      >
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <PasswordField />
        <ErrorAlert error={submit.error} />
        {unverifiedEmail && !resend.isSuccess && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={resend.isPending}
            onClick={() => resend.mutate(unverifiedEmail)}
          >
            Gửi lại email xác minh
          </button>
        )}
        <ErrorAlert error={resend.error} />
        {resend.isSuccess && <SuccessAlert>Đã gửi lại email xác minh. Hãy kiểm tra hộp thư.</SuccessAlert>}
        <button type="submit" className="btn btn-block" disabled={submit.isPending}>
          {submit.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
      <p className="form-links">
        <Link to="/forgot-password">Quên mật khẩu?</Link>
        <Link to="/register">Tạo tài khoản mới</Link>
      </p>
    </section>
  )
}
