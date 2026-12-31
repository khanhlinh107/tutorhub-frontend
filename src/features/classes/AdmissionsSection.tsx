import { useMutation } from '@tanstack/react-query'
import { ErrorAlert, SuccessAlert } from '../../components/Alert'
import { TextAreaField } from '../../components/Field'
import { readForm } from '../../lib/form'
import { AdmissionsLink } from '../registrations/AdmissionsLink'
import { classApi, type StudyClass } from './api'
import { useRefreshClass } from './useRefreshClass'

/** Puts the class on the public admissions page. */
export function AdmissionsSection({ item }: { item: StudyClass }) {
  const update = useMutation({ mutationFn: classApi.update, onSuccess: useRefreshClass(item.id) })
  const { open, info } = item.admissions
  return (
    <section className="card">
      <h2>Tuyển sinh trực tuyến</h2>
      <form
        onSubmit={(event) => {
          const form = readForm(event)
          update.mutate({ id: item.id, admissions: { open: form.open === 'on', info: form.info || null } })
        }}
      >
        <label className="choice">
          <input type="checkbox" name="open" defaultChecked={open} />
          <span>
            Nhận đăng ký qua mạng
            <small className="muted">Ai có liên kết cũng xem được tên lớp, môn học, số chỗ trống và phần dưới đây.</small>
          </span>
        </label>
        <TextAreaField
          label="Thông tin cho phụ huynh"
          name="info"
          rows={3}
          maxLength={1000}
          placeholder="Ví dụ: Tối thứ 3 và thứ 5, 18:00–19:30. Dành cho học sinh ôn thi vào lớp 10."
          defaultValue={info ?? ''}
        />
        <button type="submit" className="btn" disabled={update.isPending}>
          {update.isPending ? 'Đang lưu…' : 'Lưu tuyển sinh'}
        </button>
      </form>
      <ErrorAlert error={update.error} />
      {update.isSuccess && <SuccessAlert>Đã lưu.</SuccessAlert>}
      {open && <AdmissionsLink />}
    </section>
  )
}
