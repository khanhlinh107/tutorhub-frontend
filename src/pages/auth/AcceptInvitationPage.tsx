import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { Field, PasswordField } from '../../components/Field'
import { authApi, ROLE_LABELS } from '../../features/auth/api'
import { getErrorCode } from '../../lib/api/client'
import { readForm } from '../../lib/form'
import { useLinkToken } from '../../lib/useLinkToken'
import { InvalidLink } from './InvalidLink'

export function AcceptInvitationPage() {
  const token = useLinkToken()
  const preview = useQuery({
    queryKey: ['invitation', token],
    queryFn: () => authApi.previewInvitation(token!),
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
  })
  const accept = useMutation({
    mutationFn: (input: { fullName?: string; password?: string }) =>
      authApi.acceptInvitation({ token: token!, ...input }),
  })

  if (!token || getErrorCode(preview.error) === 'INVALID_TOKEN') {
    return <InvalidLink>Lời mời đã hết hạn, đã bị hủy hoặc đã được dùng. Hãy nhờ đơn vị gửi lại.</InvalidLink>
  }
  if (preview.isPending) {
    return (
      <p className="muted" role="status">
        Đang tải lời mời…
      </p>
    )
  }
  if (preview.isError) {
    return (
      <section className="card card-narrow">
        <h1>Chưa tải được lời mời</h1>
        <ErrorAlert error={preview.error} />
        <button type="button" className="btn" onClick={() => preview.refetch()}>
          Thử lại
        </button>
      </section>
    )
  }

  const { organizationName, email, role, accountExists } = preview.data
  if (accept.isSuccess) {
    return (
      <section className="card card-narrow" role="status">
        <h1>Đã tham gia {organizationName}</h1>
        <p>
          Đăng nhập bằng <strong>{email}</strong>. Nếu bạn thuộc nhiều đơn vị, hãy chọn đơn vị ở đầu trang.
        </p>
        <Link to="/login" className="btn">
          Tiếp tục
        </Link>
      </section>
    )
  }
  return (
    <section className="card card-narrow">
      <h1>Lời mời từ {organizationName}</h1>
      <p>
        <strong>{email}</strong> được mời tham gia với vai trò {ROLE_LABELS[role].toLowerCase()}.
      </p>
      <form
        onSubmit={(event) => {
          const { fullName, password } = readForm(event)
          accept.mutate(accountExists ? {} : { fullName, password })
        }}
      >
        {!accountExists && (
          <>
            <Field label="Họ và tên" name="fullName" required maxLength={120} autoComplete="name" />
            <PasswordField isNew />
          </>
        )}
        <ErrorAlert error={accept.error} />
        <button type="submit" className="btn btn-block" disabled={accept.isPending}>
          {accept.isPending ? 'Đang xử lý…' : 'Nhận lời mời'}
        </button>
      </form>
    </section>
  )
}
