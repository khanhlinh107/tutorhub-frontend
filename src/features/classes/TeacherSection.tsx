import { useMutation, useQuery } from '@tanstack/react-query'
import { ErrorAlert } from '../../components/Alert'
import { SelectField } from '../../components/Field'
import { formatDate, readForm } from '../../lib/form'
import { useAuth } from '../auth/authContext'
import { teacherApi } from '../teachers/api'
import { classApi, type StudyClass } from './api'
import { useRefreshClass } from './useRefreshClass'

export function TeacherSection({ item, editable }: { item: StudyClass; editable: boolean }) {
  const onSuccess = useRefreshClass(item.id)
  const unassign = useMutation({ mutationFn: classApi.unassignTeacher, onSuccess })
  return (
    <section className="card">
      <h2>Giáo viên phụ trách</h2>
      {item.teachers.length === 0 && <p className="muted">Chưa phân công giáo viên nào.</p>}
      <ul className="list">
        {item.teachers.map((teacher) => (
          <li key={teacher.id}>
            <div>
              <strong>{teacher.fullName}</strong>
              <small className="muted">Phụ trách từ {formatDate(teacher.since)}</small>
            </div>
            {editable && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={unassign.isPending}
                onClick={() => unassign.mutate({ id: item.id, teacherId: teacher.id })}
                aria-label={`Gỡ phân công ${teacher.fullName}`}
              >
                Gỡ phân công
              </button>
            )}
          </li>
        ))}
      </ul>
      <ErrorAlert error={unassign.error} />
      {editable && <AssignForm item={item} />}
    </section>
  )
}

function AssignForm({ item }: { item: StudyClass }) {
  const { me } = useAuth()
  const teachers = useQuery({ queryKey: ['teachers'], queryFn: teacherApi.list })
  const assign = useMutation({ mutationFn: classApi.assignTeacher, onSuccess: useRefreshClass(item.id) })
  // The owner of a center may teach too, without a separate teacher account.
  const choices = [
    { id: me!.membershipId!, label: `${me!.fullName} (bạn)` },
    ...(teachers.data ?? [])
      .filter((teacher) => teacher.status === 'ACTIVE')
      .map((teacher) => ({ id: teacher.id, label: `${teacher.fullName} · ${teacher.email}` })),
  ].filter((choice) => !item.teachers.some((teacher) => teacher.id === choice.id))

  return (
    <>
      <ErrorAlert error={teachers.error} />
      {choices.length > 0 && (
        <form
          className="inline-form"
          onSubmit={(event) => assign.mutate({ id: item.id, teacherId: readForm(event).teacherId })}
        >
          <SelectField key={choices.map((choice) => choice.id).join()} label="Giáo viên" name="teacherId">
            {choices.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.label}
              </option>
            ))}
          </SelectField>
          <button type="submit" className="btn" disabled={assign.isPending}>
            Phân công
          </button>
        </form>
      )}
      <ErrorAlert error={assign.error} />
    </>
  )
}
