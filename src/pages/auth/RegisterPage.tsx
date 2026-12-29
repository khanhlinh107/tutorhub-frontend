import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { Field, PasswordField } from '../../components/Field'
import { authApi, type RegisterInput } from '../../features/auth/api'
import { readForm } from '../../lib/form'

export function RegisterPage() {
  const submit = useMutation({ mutationFn: (input: RegisterInput) => authApi.register(input) })

  if (submit.isSuccess) {
    return (
      <section className="card card-narrow" role="status">
        <h1>Kiểm tra email của bạn</h1>
        <p>
          Chúng tôi đã gửi liên kết xác minh tới <strong>{submit.variables.email}</strong>. Mở liên kết đó để kích hoạt
          tài khoản. Liên kết có hiệu lực 24 giờ.
        </p>
        <Link to="/login" className="btn">
          Tới trang đăng nhập
        </Link>
      </section>
    )
  }

  return (
    <section className="card card-narrow">
      <h1>Tạo tài khoản</h1>
      <p className="muted">Dành cho chủ lớp hoặc trung tâm. Bắt đầu miễn phí với 2 lớp và 60 học sinh.</p>
      <form onSubmit={(event) => submit.mutate(readForm(event) as unknown as RegisterInput)}>
        <Field label="Họ và tên" name="fullName" required maxLength={120} autoComplete="name" />
        <Field
          label="Tên lớp hoặc trung tâm"
          name="organizationName"
          required
          maxLength={120}
          hint="Bạn có thể đổi tên sau."
        />
        <Field label="Email" name="email" type="email" required maxLength={254} autoComplete="email" />
        <PasswordField isNew />
        <ErrorAlert error={submit.error} />
        <button type="submit" className="btn btn-block" disabled={submit.isPending}>
          {submit.isPending ? 'Đang tạo…' : 'Tạo tài khoản'}
        </button>
      </form>
      <p className="form-links">
        <Link to="/login">Đã có tài khoản? Đăng nhập</Link>
      </p>
    </section>
  )
}
