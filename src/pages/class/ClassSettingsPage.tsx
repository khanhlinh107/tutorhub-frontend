import { useMutation } from '@tanstack/react-query'
import { ErrorAlert, SuccessAlert } from '../../components/Alert'
import { useAuth } from '../../features/auth/authContext'
import { AdmissionsSection } from '../../features/classes/AdmissionsSection'
import { classApi, classDetails } from '../../features/classes/api'
import { ClassFields } from '../../features/classes/ClassFields'
import { TeacherSection } from '../../features/classes/TeacherSection'
import { useRefreshClass } from '../../features/classes/useRefreshClass'
import { useStudyClass } from '../../features/classes/useStudyClass'
import { hasCenterFeatures } from '../../features/organization/api'
import { FeeSection } from '../../features/tuition/FeeSection'
import { readForm } from '../../lib/form'

export function ClassSettingsPage() {
  const { me } = useAuth()
  const item = useStudyClass()
  return (
    <>
      <DetailsForm />
      <FeeSection item={item} />
      {hasCenterFeatures(me?.organization ?? null) && <TeacherSection item={item} />}
      {item.status === 'ACTIVE' && <AdmissionsSection item={item} />}
    </>
  )
}

function DetailsForm() {
  const item = useStudyClass()
  const refresh = useRefreshClass(item.id)
  const update = useMutation({ mutationFn: classApi.update, onSuccess: refresh })
  const closed = item.status === 'CLOSED'
  return (
    <section className="card">
      <h2>Thông tin lớp</h2>
      <form
        className="inline-form"
        onSubmit={(event) => update.mutate({ id: item.id, details: classDetails(readForm(event)) })}
      >
        <ClassFields item={item} />
        <button type="submit" className="btn" disabled={update.isPending}>
          {update.isPending ? 'Đang lưu…' : 'Lưu thiết lập'}
        </button>
        {item.status === 'DRAFT' && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={update.isPending}
            onClick={() => update.mutate({ id: item.id, status: 'ACTIVE' })}
          >
            Mở lớp
          </button>
        )}
        <button
          type="button"
          className={`btn ${closed ? 'btn-secondary' : 'btn-danger'}`}
          disabled={update.isPending}
          onClick={() => {
            if (
              closed ||
              window.confirm(
                `Đóng lớp ${item.name}? Các buổi học sắp tới sẽ bị hủy. Dữ liệu vẫn được giữ và bạn có thể mở lại lớp.`,
              )
            ) {
              update.mutate({ id: item.id, status: closed ? 'ACTIVE' : 'CLOSED' })
            }
          }}
        >
          {closed ? 'Mở lại lớp' : 'Đóng lớp'}
        </button>
      </form>
      <ErrorAlert error={update.error} />
      {update.isSuccess && <SuccessAlert>Đã lưu.</SuccessAlert>}
    </section>
  )
}
