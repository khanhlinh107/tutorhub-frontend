import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert, WarningAlert } from '../components/Alert'
import { useAuth } from '../features/auth/authContext'
import { AdmissionsSection } from '../features/classes/AdmissionsSection'
import { CLASS_STATUS_LABELS, classApi, classDetails, freePlaces, type StudyClass } from '../features/classes/api'
import { ClassFields } from '../features/classes/ClassFields'
import { EnrollForm } from '../features/classes/EnrollForm'
import { Roster } from '../features/classes/Roster'
import { SizeBadge } from '../features/classes/SizeBadge'
import { TeacherSection } from '../features/classes/TeacherSection'
import { useRefreshClass } from '../features/classes/useRefreshClass'
import { hasCenterFeatures } from '../features/organization/api'
import { readForm } from '../lib/form'

/** The owner manages the class; an assigned teacher sees the same data read-only. */
export function ClassDetailPage() {
  const { id = '' } = useParams()
  const { me } = useAuth()
  const query = useQuery({ queryKey: ['class', id], queryFn: () => classApi.get(id) })
  const enrollments = useQuery({ queryKey: ['class', id, 'enrollments'], queryFn: () => classApi.enrollments(id) })
  const isOwner = me?.role === 'OWNER'

  if (query.isPending) {
    return (
      <p className="muted" role="status">
        Đang tải…
      </p>
    )
  }
  const back = (
    <p>
      <Link to="/classes">← Danh sách lớp</Link>
    </p>
  )
  if (query.isError) {
    return (
      <section className="card">
        <h1>Không mở được lớp</h1>
        <ErrorAlert error={query.error} />
        {back}
      </section>
    )
  }
  const item = query.data
  return (
    <>
      {back}
      <h1>{item.name}</h1>
      <div className="status-row">
        <span className={`badge ${item.status === 'ACTIVE' ? 'badge-ok' : ''}`}>{CLASS_STATUS_LABELS[item.status]}</span>
        <SizeBadge item={item} />
        <span className="muted">{item.subject}</span>
      </div>
      {isOwner && item.status !== 'CLOSED' && freePlaces(item) === 0 && (
        <WarningAlert>
          Lớp đã đầy ({item.activeStudents}/{item.capacity}). Hãy tăng sĩ số hoặc rút bớt học sinh trước khi ghi danh
          thêm.
        </WarningAlert>
      )}
      {isOwner && item.status !== 'CLOSED' && (
        <EnrollForm
          item={item}
          enrolledIds={(enrollments.data ?? []).filter((e) => e.status === 'ACTIVE').map((e) => e.studentId)}
        />
      )}
      <Roster classId={id} query={enrollments} editable={isOwner} />
      {(isOwner ? hasCenterFeatures(me.organization) : item.teachers.length > 0) && (
        <TeacherSection item={item} editable={isOwner} />
      )}
      {isOwner && item.status === 'ACTIVE' && <AdmissionsSection item={item} />}
      {isOwner && <SettingsForm item={item} />}
    </>
  )
}

function SettingsForm({ item }: { item: StudyClass }) {
  const refresh = useRefreshClass(item.id)
  const update = useMutation({ mutationFn: classApi.update, onSuccess: refresh })
  const closed = item.status === 'CLOSED'
  return (
    <section className="card">
      <h2>Thiết lập lớp</h2>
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
          className="btn btn-secondary"
          disabled={update.isPending}
          onClick={() => {
            if (closed || window.confirm(`Đóng lớp ${item.name}? Dữ liệu vẫn được giữ và bạn có thể mở lại.`)) {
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
