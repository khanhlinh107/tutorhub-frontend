import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ErrorAlert, SuccessAlert } from '../components/Alert'
import { Field, TextAreaField } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { assignmentApi, assignmentDetail, submissionDetail, type Submission, type Work } from '../features/assignments/api'
import { formatScore, parseScore, punctuality, scoreProblem } from '../features/assignments/describe'
import { useRefreshAssignments } from '../features/assignments/useRefreshAssignments'
import { WorkCard } from '../features/assignments/WorkCard'
import { getErrorCode } from '../lib/api/client'
import { formatDateTime } from '../lib/form'
import { useLeaveWarning } from '../lib/useLeaveWarning'

/** Grades the work of one student, and goes through the work of the others one by one. */
export function SubmissionPage() {
  const { id = '' } = useParams()
  const query = useQuery(submissionDetail(id))
  return (
    <Loaded query={query}>
      {(submission) => (
        <Content
          key={`${submission.id} ${submission.attemptNo}`}
          submission={submission}
          onReload={() => query.refetch()}
        />
      )}
    </Loaded>
  )
}

function Content({ submission, onReload }: { submission: Submission; onReload: () => void }) {
  const { id, assignmentId, studentName, maxScore, attemptNo, gradePublished } = submission
  const [message, setMessage] = useState((useLocation().state as { message?: string } | null)?.message)
  const [score, setScore] = useState(submission.score === null ? '' : formatScore(submission.score))
  const [feedback, setFeedback] = useState(submission.feedback ?? '')
  const [touched, setTouched] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const refresh = useRefreshAssignments()

  const works = useQuery(assignmentDetail(assignmentId)).data?.students.flatMap(({ work }) => work ?? []) ?? []
  const index = works.findIndex((work) => work.id === id)
  const waiting = [...works.slice(index + 1), ...works.slice(0, Math.max(index, 0))].filter(
    (work) => work.score === null,
  )

  const save = useMutation({
    mutationFn: (grade: { score: number; feedback: string | null; goOn: boolean }) =>
      assignmentApi.grade({ id, attemptNo, score: grade.score, feedback: grade.feedback }),
    onMutate: () => setMessage(undefined),
    onSuccess: async (graded, { goOn }) => {
      const wasLast = submission.score === null && works.length > 0 && waiting.length === 0
      queryClient.setQueryData(submissionDetail(id).queryKey, graded)
      await refresh()
      setTouched(false)
      const saved = `Đã lưu điểm của ${studentName}.`
      if (goOn) await navigate(`/submissions/${waiting[0].id}`, { state: { message: saved } })
      else if (wasLast) {
        await navigate(`/assignments/${assignmentId}`, {
          state: { message: `${saved} Không còn bài nào chờ chấm.` },
        })
      } else setMessage(saved)
    },
  })
  useLeaveWarning(touched, 'Điểm chưa được lưu. Rời trang này?')

  return (
    <>
      <p>
        <Link to={`/assignments/${assignmentId}`}>← {submission.assignmentTitle}</Link>
      </p>
      <PageHeader
        title={studentName}
        note={[
          submission.className,
          `nộp ${formatDateTime(submission.submittedAt)}, ${punctuality(submission.minutesLate)}`,
          attemptNo > 1 && `lần nộp thứ ${attemptNo}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <Neighbour label="Bài trước" work={works[index - 1]} />
        <Neighbour label="Bài sau" work={index < 0 ? undefined : works[index + 1]} />
      </PageHeader>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      <form
        onChange={() => setTouched(true)}
        onSubmit={(event) => {
          event.preventDefault()
          const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
          save.mutate({
            score: parseScore(score)!,
            feedback: feedback.trim() || null,
            goOn: button?.value === 'next',
          })
        }}
      >
        <div className="with-side">
          <WorkCard work={submission} />
          <section className="card form-card grade-card">
            <h2>Chấm điểm</h2>
            <Field
              label={`Điểm (thang ${maxScore})`}
              required
              inputMode="decimal"
              autoComplete="off"
              value={score}
              onChange={(event) => {
                setScore(event.target.value)
                event.target.setCustomValidity(scoreProblem(event.target.value, maxScore))
              }}
            />
            <TextAreaField
              label="Nhận xét cho em"
              rows={5}
              maxLength={2000}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
            />
            {submission.gradedAt && (
              <p className="muted">
                {submission.gradedBy} chấm lúc {formatDateTime(submission.gradedAt)}.
              </p>
            )}
          </section>
        </div>
        <div className="save-bar">
          <ErrorAlert error={save.error} />
          {getErrorCode(save.error) === 'SUBMISSION_CHANGED' && (
            <button type="button" className="btn btn-secondary" onClick={onReload}>
              Xem bài mới
            </button>
          )}
          <span className="muted">
            {waiting.length > 0 && `Còn ${waiting.length} bài chờ chấm. `}
            {gradePublished
              ? 'Điểm đã công bố, em thấy ngay khi bạn sửa.'
              : 'Học sinh chỉ thấy điểm sau khi bạn công bố.'}
          </span>
          <button
            type="submit"
            className={`btn ${waiting.length > 0 ? 'btn-secondary' : ''}`}
            disabled={save.isPending}
          >
            {save.isPending ? 'Đang lưu…' : 'Lưu'}
          </button>
          {waiting.length > 0 && (
            <button type="submit" value="next" className="btn" disabled={save.isPending}>
              Lưu và chấm bài tiếp
            </button>
          )}
        </div>
      </form>
    </>
  )
}

function Neighbour({ label, work }: { label: string; work: Work | undefined }) {
  return work ? (
    <Link className="btn btn-secondary" to={`/submissions/${work.id}`}>
      {label}
    </Link>
  ) : (
    <button type="button" className="btn btn-secondary" disabled>
      {label}
    </button>
  )
}
