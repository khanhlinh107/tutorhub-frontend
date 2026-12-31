import { useMutation } from '@tanstack/react-query'
import { ErrorAlert } from '../../components/Alert'
import { Field, SelectField } from '../../components/Field'
import { readForm, today } from '../../lib/form'
import { RELATIONSHIP_LABELS, type Relationship } from '../students/api'
import { feeText } from '../tuition/describe'
import { admissionsApi, type OpenClass } from './api'

/** The public form. The request reaches the owner only after the emailed link is opened. */
export function RegistrationForm({ slug, item, onCancel }: { slug: string; item: OpenClass; onCancel: () => void }) {
  const submit = useMutation({ mutationFn: admissionsApi.submit })
  if (submit.isSuccess) {
    return (
      <section className="card" role="status">
        <h2>Còn một bước: kiểm tra email</h2>
        <p>
          Chúng tôi đã gửi liên kết xác nhận tới <strong>{submit.variables.email}</strong>. Hãy mở liên kết đó trong 3
          ngày để gửi đăng ký.
        </p>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Đăng ký lớp hoặc học sinh khác
        </button>
      </section>
    )
  }
  return (
    <section className="card">
      <h2>Đăng ký lớp {item.name}</h2>
      {item.fee && <p className="muted">Học phí {feeText(item.fee)}</p>}
      {item.freePlaces === 0 && (
        <p className="muted">Lớp đã đủ chỗ. Bạn vẫn có thể đăng ký để được báo khi có chỗ trống.</p>
      )}
      <form
        onSubmit={(event) => {
          const form = readForm(event)
          submit.mutate({
            slug,
            classId: item.id,
            studentName: form.studentName,
            dateOfBirth: form.dateOfBirth || null,
            guardianName: form.guardianName,
            relationship: form.relationship as Relationship,
            email: form.email,
            phone: form.phone || null,
          })
        }}
      >
        <div className="inline-form">
          <Field label="Họ và tên học sinh" name="studentName" required maxLength={120} autoFocus autoComplete="off" />
          <Field label="Ngày sinh" name="dateOfBirth" type="date" min="1900-01-01" max={today()} />
        </div>
        <div className="inline-form">
          <Field label="Họ và tên phụ huynh" name="guardianName" required maxLength={120} autoComplete="name" />
          <SelectField label="Quan hệ với học sinh" name="relationship" required defaultValue="">
            <option value="" disabled>
              Chọn…
            </option>
            {Object.entries(RELATIONSHIP_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="inline-form">
          <Field
            label="Email phụ huynh"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            hint="Dùng để xác nhận đăng ký và nhận kết quả."
          />
          <Field
            label="Số điện thoại"
            name="phone"
            type="tel"
            maxLength={20}
            pattern="\+?[0-9][0-9 .\-]{7,18}"
            title="8 đến 19 chữ số, có thể bắt đầu bằng dấu +"
            autoComplete="tel"
            hint="Không bắt buộc."
          />
        </div>
        <ErrorAlert error={submit.error} />
        <div className="actions">
          <button type="submit" className="btn" disabled={submit.isPending}>
            {submit.isPending ? 'Đang gửi…' : 'Gửi đăng ký'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Hủy
          </button>
        </div>
      </form>
    </section>
  )
}
