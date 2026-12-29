import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ErrorAlert, SuccessAlert } from '../components/Alert'
import { Field } from '../components/Field'
import { QueryState } from '../components/QueryState'
import { teacherApi } from '../features/teachers/api'
import { formatDate, readForm } from '../lib/form'

export function TeachersPage() {
  const queryClient = useQueryClient()
  const teachers = useQuery({ queryKey: ['teachers'], queryFn: teacherApi.list })
  const invitations = useQuery({ queryKey: ['teacher-invitations'], queryFn: teacherApi.invitations })
  const refreshInvitations = () => queryClient.invalidateQueries({ queryKey: ['teacher-invitations'] })

  const invite = useMutation({ mutationFn: teacherApi.invite, onSuccess: refreshInvitations })
  const cancel = useMutation({ mutationFn: teacherApi.cancelInvitation, onSuccess: refreshInvitations })
  const setStatus = useMutation({
    mutationFn: teacherApi.setStatus,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teachers'] }),
  })

  return (
    <>
      <h1>Giáo viên</h1>
      <section className="card">
        <h2>Mời giáo viên</h2>
        <form
          className="inline-form"
          onSubmit={(event) => {
            const form = event.currentTarget
            invite.mutate(readForm(event).email, { onSuccess: () => form.reset() })
          }}
        >
          <Field label="Email giáo viên" name="email" type="email" required maxLength={254} autoComplete="off" />
          <button type="submit" className="btn" disabled={invite.isPending}>
            {invite.isPending ? 'Đang gửi…' : 'Gửi lời mời'}
          </button>
        </form>
        <ErrorAlert error={invite.error} />
        {invite.isSuccess && <SuccessAlert>Đã gửi lời mời tới {invite.variables}.</SuccessAlert>}
      </section>

      <section className="card">
        <h2>Đang tham gia</h2>
        <ErrorAlert error={setStatus.error} />
        <QueryState query={teachers} empty="Chưa có giáo viên nào. Hãy gửi lời mời đầu tiên.">
          {(items) => (
            <ul className="list">
              {items.map((teacher) => {
                const locked = teacher.status === 'LOCKED'
                return (
                  <li key={teacher.id}>
                    <div>
                      <strong>{teacher.fullName}</strong>
                      <span className={`badge ${locked ? 'badge-error' : 'badge-ok'}`}>
                        {locked ? 'Đã khóa' : 'Đang hoạt động'}
                      </span>
                      <small className="muted">
                        {teacher.email} · tham gia {formatDate(teacher.joinedAt)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={setStatus.isPending}
                      onClick={() => {
                        if (locked || window.confirm(`Khóa ${teacher.fullName}? Người này sẽ mất quyền truy cập ngay.`)) {
                          setStatus.mutate({ id: teacher.id, status: locked ? 'ACTIVE' : 'LOCKED' })
                        }
                      }}
                      aria-label={`${locked ? 'Mở khóa' : 'Khóa'} ${teacher.fullName}`}
                    >
                      {locked ? 'Mở khóa' : 'Khóa'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </QueryState>
      </section>

      <section className="card">
        <h2>Lời mời đang chờ</h2>
        <ErrorAlert error={cancel.error} />
        <QueryState query={invitations} empty="Không có lời mời nào đang chờ.">
          {(items) => (
            <ul className="list">
              {items.map((invitation) => (
                <li key={invitation.id}>
                  <div>
                    <strong>{invitation.email}</strong>
                    <small className="muted">
                      {invitation.expired ? 'Đã hết hạn. Gửi lại để tạo liên kết mới.' : `Hết hạn ${formatDate(invitation.expiresAt)}`}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={cancel.isPending}
                    onClick={() => cancel.mutate(invitation.id)}
                    aria-label={`Hủy lời mời ${invitation.email}`}
                  >
                    Hủy lời mời
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </>
  )
}
