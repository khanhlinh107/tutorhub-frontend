import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { assignmentApi } from '../features/assignments/api'
import { AssignmentForm, type AssignmentDraft } from '../features/assignments/AssignmentForm'
import { useRefreshAssignments } from '../features/assignments/useRefreshAssignments'
import { ClassField } from '../features/classes/ClassSelect'

export function NewAssignmentPage() {
  const classId = useSearchParams()[0].get('class') ?? undefined
  const navigate = useNavigate()
  const refresh = useRefreshAssignments()
  const create = useMutation({
    mutationFn: ({ status, ...draft }: AssignmentDraft) => assignmentApi.create({ ...draft, status: status! }),
    onSuccess: async (created) => {
      await refresh(created)
      if (created.status === 'DRAFT') {
        await navigate('/assignments?status=DRAFT', {
          state: { message: `Đã lưu bản nháp “${created.title}”. Học sinh chưa thấy bài này.` },
        })
      } else {
        await navigate(`/assignments/${created.id}`, {
          state: { message: `Đã giao bài cho ${created.students.length} học sinh lớp ${created.className}.` },
        })
      }
    },
  })
  return (
    <>
      <p>
        <Link to={classId ? `/classes/${classId}/assignments` : '/assignments'}>← Bài tập</Link>
      </p>
      <PageHeader title="Giao bài mới" />
      <AssignmentForm classField={<ClassField preferred={classId} />} save={create} />
    </>
  )
}
