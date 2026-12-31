import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { Field } from '../components/Field'
import { useAuth } from '../features/auth/authContext'
import { formatPeriod } from '../features/classes/period'
import { studentApi, studentProfile, type StudentDetail } from '../features/students/api'
import { GuardianSection } from '../features/students/GuardianSection'
import { AccountBadge } from '../features/students/GuardianSummary'
import { StudentFields } from '../features/students/profileFields'
import { StudentInvoices } from '../features/tuition/StudentInvoices'
import { formatDate, readForm } from '../lib/form'

/** The owner manages the profile; teachers, parents and the student get a read-only view. */
export function StudentDetailPage() {
  const { id = '' } = useParams()
  const { me } = useAuth()
  const query = useQuery({ queryKey: ['student', id], queryFn: () => studentApi.get(id) })
  const isStaff = me?.role === 'OWNER' || me?.role === 'TEACHER'

  if (query.isPending) {
    return (
      <p className="muted" role="status">
        Đang tải…
      </p>
    )
  }
  const back = <Link to={isStaff ? '/students' : '/'}>{isStaff ? '← Danh sách học sinh' : '← Tổng quan'}</Link>
  if (query.isLoadingError) {
    return (
      <section className="card">
        <h1>Không mở được hồ sơ</h1>
        <ErrorAlert error={query.error} />
        <p>{back}</p>
      </section>
    )
  }
  const student = query.data
  const active = student.status === 'ACTIVE'
  return (
    <>
      <p>{back}</p>
      <h1>{student.fullName}</h1>
      {!active && <WarningAlert>Hồ sơ đã lưu trữ. Lịch sử học vẫn được giữ.</WarningAlert>}
      {me?.role === 'OWNER' ? <ProfileForm student={student} /> : <ProfileFacts student={student} />}
      <EnrollmentHistory student={student} linkClasses={isStaff} />
      {me?.role === 'OWNER' && <StudentInvoices studentId={id} />}
      {student.guardians && <GuardianSection studentId={id} guardians={student.guardians} editable={active} />}
      {student.account && <AccountSection student={student} />}
    </>
  )
}

function ProfileFacts({ student }: { student: StudentDetail }) {
  return (
    <section className="card">
      <h2>Thông tin</h2>
      <dl className="facts">
        <div>
          <dt>Mã học sinh</dt>
          <dd>{student.code}</dd>
        </div>
        <div>
          <dt>Ngày sinh</dt>
          <dd>{student.dateOfBirth ? formatDate(student.dateOfBirth) : 'Chưa có'}</dd>
        </div>
      </dl>
    </section>
  )
}

function ProfileForm({ student }: { student: StudentDetail }) {
  const queryClient = useQueryClient()
  const update = useMutation({
    mutationFn: studentApi.update,
    onSuccess: (data) => {
      queryClient.setQueryData(['student', student.id], data)
      // The name and status also appear in lists, class rosters and next to guardians.
      return Promise.all(
        ['students', 'class', 'guardians'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      )
    },
  })
  const active = student.status === 'ACTIVE'
  const enrolled = student.enrollments.some((item) => item.status === 'ACTIVE')
  return (
    <section className="card">
      <h2>Thông tin</h2>
      <form
        className="inline-form"
        onSubmit={(event) => update.mutate({ id: student.id, profile: studentProfile(readForm(event)) })}
      >
        <StudentFields student={student} />
        <button type="submit" className="btn" disabled={update.isPending}>
          {update.isPending ? 'Đang lưu…' : 'Lưu thông tin'}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={update.isPending || (active && enrolled)}
          title={active && enrolled ? 'Rút học sinh khỏi các lớp trước khi lưu trữ' : undefined}
          onClick={() => update.mutate({ id: student.id, status: active ? 'ARCHIVED' : 'ACTIVE' })}
        >
          {active ? 'Lưu trữ hồ sơ' : 'Khôi phục hồ sơ'}
        </button>
      </form>
      <ErrorAlert error={update.error} />
      {update.isSuccess && <SuccessAlert>Đã lưu.</SuccessAlert>}
    </section>
  )
}

function EnrollmentHistory({ student, linkClasses }: { student: StudentDetail; linkClasses: boolean }) {
  return (
    <section className="card">
      <h2>Lịch sử học</h2>
      {student.enrollments.length === 0 ? (
        <p className="muted">Chưa tham gia lớp nào.</p>
      ) : (
        <ul className="list">
          {student.enrollments.map((item) => (
            <li key={item.id}>
              <div>
                {linkClasses ? (
                  <Link to={`/classes/${item.classId}`}>
                    <strong>{item.className}</strong>
                  </Link>
                ) : (
                  <strong>{item.className}</strong>
                )}
                <span className={`badge ${item.status === 'ACTIVE' ? 'badge-ok' : ''}`}>
                  {item.status === 'ACTIVE' ? 'Đang học' : 'Đã rút'}
                </span>
                <small className="muted">
                  {item.subject} · {formatPeriod(item)}
                </small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AccountSection({ student }: { student: StudentDetail }) {
  const queryClient = useQueryClient()
  const invite = useMutation({
    mutationFn: studentApi.invite,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['student', student.id] }),
  })
  const { status, email } = student.account!
  return (
    <section className="card">
      <h2>
        Tài khoản học sinh <AccountBadge status={status} />
      </h2>
      {status === 'ACTIVE' ? (
        <p>Đăng nhập bằng {email}.</p>
      ) : (
        <>
          <p className="muted">
            {status === 'INVITED'
              ? `Lời mời đã gửi tới ${email}. Gửi lại thì liên kết cũ không còn dùng được.`
              : 'Không bắt buộc. Học sinh có tài khoản sẽ tự xem được lớp của mình.'}
          </p>
          {student.status === 'ACTIVE' && (
            <form
              className="inline-form"
              onSubmit={(event) => invite.mutate({ id: student.id, email: readForm(event).email })}
            >
              <Field label="Email học sinh" name="email" type="email" required maxLength={254} autoComplete="off" />
              <button type="submit" className="btn" disabled={invite.isPending}>
                {invite.isPending ? 'Đang gửi…' : 'Gửi lời mời'}
              </button>
            </form>
          )}
          <ErrorAlert error={invite.error} />
          {invite.isSuccess && <SuccessAlert>Đã gửi lời mời tới {invite.variables.email}.</SuccessAlert>}
        </>
      )}
    </section>
  )
}
