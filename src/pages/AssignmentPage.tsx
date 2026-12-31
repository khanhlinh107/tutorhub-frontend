import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert } from '../components/Alert'
import { Dialog } from '../components/Dialog'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { Stats } from '../components/Stats'
import { assignmentApi, assignmentDetail, type AssignmentDetail } from '../features/assignments/api'
import { SubmissionTable } from '../features/assignments/SubmissionTable'
import { useRefreshAssignments } from '../features/assignments/useRefreshAssignments'
import { FileList } from '../features/files/FileList'
import { formatMoment } from '../lib/dates'

export function AssignmentPage() {
  const { id = '' } = useParams()
  const query = useQuery(assignmentDetail(id))
  return (
    <Loaded query={query}>
      {(assignment) =>
        assignment.status === 'DRAFT' ? <Navigate to="edit" replace /> : <Content key={id} assignment={assignment} />
      }
    </Loaded>
  )
}

function Content({ assignment }: { assignment: AssignmentDetail }) {
  const { id, title, className, dueAt, maxScore, status, students } = assignment
  const [message, setMessage] = useState((useLocation().state as { message?: string } | null)?.message)
  const [publishing, setPublishing] = useState(false)
  const refresh = useRefreshAssignments()
  const isOpen = status === 'PUBLISHED'
  const work = students.flatMap((student) => student.work ?? [])
  const ungraded = work.filter(({ score }) => score === null).length
  const unpublished = work.filter(({ score, gradePublished }) => score !== null && !gradePublished).length

  const changeStatus = useMutation({
    mutationFn: assignmentApi.update,
    onMutate: () => setMessage(undefined),
    onSuccess: async (changed) => {
      await refresh(changed)
      setMessage(
        changed.status === 'CLOSED'
          ? 'Đã đóng bài. Học sinh không nộp được nữa, bạn vẫn chấm và công bố điểm được.'
          : 'Đã mở lại, học sinh nộp bài được.',
      )
    },
  })
  const publish = useMutation({
    mutationFn: () => assignmentApi.publishGrades(id),
    onSuccess: async (changed) => {
      await refresh(changed)
      setPublishing(false)
      setMessage(`Đã công bố ${unpublished} điểm.`)
    },
  })

  return (
    <>
      <p>
        <Link to={isOpen ? '/assignments' : '/assignments?status=CLOSED'}>← Bài tập</Link>
      </p>
      <PageHeader
        title={title}
        note={[className, `hạn ${formatMoment(dueAt)}`, `thang điểm ${maxScore}`, !isOpen && 'đã đóng']
          .filter(Boolean)
          .join(' · ')}
      >
        <Link className="btn btn-secondary" to="edit">
          Sửa bài
        </Link>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={changeStatus.isPending}
          onClick={() => changeStatus.mutate({ id, status: isOpen ? 'CLOSED' : 'PUBLISHED' })}
        >
          {isOpen ? 'Đóng bài' : 'Mở lại bài'}
        </button>
        {unpublished > 0 && (
          <button type="button" className="btn" onClick={() => setPublishing(true)}>
            Công bố điểm
          </button>
        )}
      </PageHeader>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      <ErrorAlert error={changeStatus.error} />
      <Stats
        items={[
          { label: 'Đã nộp', value: `${work.length}/${students.length}` },
          { label: 'Nộp muộn', value: work.filter(({ minutesLate }) => minutesLate > 0).length },
          { label: 'Chờ chấm', value: ungraded },
          { label: 'Đã chấm, chưa công bố', value: unpublished },
        ]}
      />
      <Task assignment={assignment} />
      <SubmissionTable students={students} />
      {publishing && (
        <Dialog title={`Công bố ${unpublished} điểm?`} onClose={() => setPublishing(false)}>
          <p className="muted">
            {unpublished} học sinh sẽ thấy điểm và nhận xét của mình. Sau đó bạn vẫn sửa được, mỗi lần sửa được ghi vào
            nhật ký.
          </p>
          {ungraded > 0 && <p className="muted">Còn {ungraded} bài chưa chấm, bạn công bố tiếp sau khi chấm xong.</p>}
          <ErrorAlert error={publish.error} />
          <div className="actions">
            <button type="button" className="btn btn-secondary" onClick={() => setPublishing(false)}>
              Để sau
            </button>
            <button type="button" className="btn" disabled={publish.isPending} onClick={() => publish.mutate()}>
              {publish.isPending ? 'Đang công bố…' : 'Công bố điểm'}
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

/** What the students were asked to do, folded away because the work matters more here. */
function Task({ assignment: { description, files } }: { assignment: AssignmentDetail }) {
  if (!description && files.length === 0) return null
  return (
    <details className="card task">
      <summary>Đề bài{files.length > 0 && ` và ${files.length} tệp đính kèm`}</summary>
      {description && <p className="long-text">{description}</p>}
      {files.length > 0 && <FileList files={files} />}
    </details>
  )
}
