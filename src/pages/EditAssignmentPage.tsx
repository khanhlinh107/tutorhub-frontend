import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorAlert } from '../components/Alert'
import { Dialog } from '../components/Dialog'
import { Field } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { assignmentApi, assignmentDetail, type AssignmentDetail } from '../features/assignments/api'
import { AssignmentForm, type AssignmentDraft } from '../features/assignments/AssignmentForm'
import { useRefreshAssignments } from '../features/assignments/useRefreshAssignments'

export function EditAssignmentPage() {
  const { id = '' } = useParams()
  const query = useQuery(assignmentDetail(id))
  return <Loaded query={query}>{(assignment) => <Content key={id} assignment={assignment} />}</Loaded>
}

function Content({ assignment }: { assignment: AssignmentDetail }) {
  const { id, title, className, status, students } = assignment
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()
  const refresh = useRefreshAssignments()
  const isDraft = status === 'DRAFT'
  const update = useMutation({
    mutationFn: ({ details, status: next }: AssignmentDraft) =>
      assignmentApi.update({ id, details, status: next === 'PUBLISHED' ? next : undefined }),
    onSuccess: async (changed) => {
      await refresh(changed)
      if (changed.status === 'DRAFT') {
        await navigate('/assignments?status=DRAFT', { state: { message: `Đã lưu bản nháp “${changed.title}”.` } })
      } else {
        await navigate(`/assignments/${id}`, {
          state: {
            message: isDraft ? `Đã giao bài cho ${changed.students.length} học sinh lớp ${className}.` : 'Đã lưu thay đổi.',
          },
        })
      }
    },
  })
  const remove = useMutation({
    mutationFn: () => assignmentApi.remove(id),
    onSuccess: async () => {
      await navigate(isDraft ? '/assignments?status=DRAFT' : '/assignments', { state: { message: `Đã xóa “${title}”.` } })
      // After leaving, so the page does not ask for what is gone.
      await refresh()
    },
  })
  return (
    <>
      <p>
        <Link to={isDraft ? '/assignments?status=DRAFT' : `/assignments/${id}`}>← {isDraft ? 'Bản nháp' : title}</Link>
      </p>
      <PageHeader title={isDraft ? 'Sửa bản nháp' : 'Sửa bài tập'}>
        {students.every(({ work }) => !work) && (
          <button type="button" className="btn btn-danger" onClick={() => setDeleting(true)}>
            {isDraft ? 'Xóa bản nháp' : 'Xóa bài tập'}
          </button>
        )}
      </PageHeader>
      <AssignmentForm
        assignment={assignment}
        classField={<Field label="Lớp" disabled value={className} />}
        save={update}
      />
      {deleting && (
        <Dialog title={`Xóa “${title}”?`} onClose={() => setDeleting(false)}>
          <p className="muted">
            Bài tập và các tệp đính kèm bị xóa hẳn{!isDraft && ', học sinh không còn thấy bài này'}.
          </p>
          <ErrorAlert error={remove.error} />
          <div className="actions">
            <button type="button" className="btn btn-secondary" onClick={() => setDeleting(false)}>
              Bỏ qua
            </button>
            <button type="button" className="btn btn-danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
              Xóa
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
