import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SuccessAlert } from '../../components/Alert'
import { PageHeader } from '../../components/PageHeader'
import { Loaded } from '../../components/QueryState'
import { formatScore, punctuality } from '../../features/assignments/describe'
import { FileList } from '../../features/files/FileList'
import { studentAssignment, type OwnWork, type StudentAssignmentDetail } from '../../features/portal/api'
import { HandInForm } from '../../features/portal/HandInForm'
import { TaskCard } from '../../features/portal/TaskCard'
import { useMyStudent } from '../../features/portal/useMyStudent'
import { formatDayMonth, formatMoment } from '../../lib/dates'
import { formatDateTime } from '../../lib/form'

/** One assignment from the student's side: do it, see what was handed in, and read the grade. */
export function MyAssignmentPage() {
  const { id = '' } = useParams()
  const student = useMyStudent()
  const query = useQuery(studentAssignment(student.id, id))
  const [message, setMessage] = useState<string>()
  return (
    <>
      <p>
        <Link to="/my/homework">← Bài tập</Link>
      </p>
      <Loaded query={query}>
        {(assignment) => (
          <>
            <PageHeader title={assignment.title} note={noteOf(assignment)} />
            {message && <SuccessAlert>{message}</SuccessAlert>}
            <Content
              // A new attempt starts with fresh forms.
              key={`${id} ${assignment.work?.attemptNo ?? 0}`}
              studentId={student.id}
              assignment={assignment}
              onMessage={setMessage}
              onReload={() => query.refetch()}
            />
          </>
        )}
      </Loaded>
    </>
  )
}

const noteOf = ({ className, dueAt, maxScore }: StudentAssignmentDetail) =>
  `${className} · hạn ${formatMoment(dueAt)} · thang điểm ${maxScore}`

function Content({
  studentId,
  assignment,
  onMessage,
  onReload,
}: {
  studentId: string
  assignment: StudentAssignmentDetail
  onMessage: (message?: string) => void
  onReload: () => void
}) {
  const { work, canSubmit, inClass, state } = assignment
  const [writing, setWriting] = useState(!work)
  if (canSubmit && writing) {
    return (
      <HandInForm
        studentId={studentId}
        assignment={assignment}
        onDone={() => {
          onMessage(work ? 'Đã nộp lại bài.' : 'Đã nộp bài.')
          window.scrollTo(0, 0) // the message is at the top, the button was at the bottom
        }}
        onClose={work ? () => setWriting(false) : undefined}
        onReload={onReload}
      />
    )
  }
  if (work && state === 'GRADED') {
    return (
      <div className="side-first">
        <Grade work={work} maxScore={assignment.maxScore} />
        <div>
          <HandedIn work={work} />
          <TaskCard assignment={assignment} />
        </div>
      </div>
    )
  }
  return (
    <div className="halves">
      <TaskCard assignment={assignment} />
      {work ? (
        <HandedIn work={work}>
          <p className="muted">Điểm hiện ra khi giáo viên công bố.</p>
          {canSubmit && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  onMessage(undefined)
                  setWriting(true)
                }}
              >
                Sửa và nộp lại
              </button>
              <p className="muted">
                Em nộp lại được tới {assignment.dueAt.slice(11, 16)} ngày {formatDayMonth(assignment.dueAt)}. Bài được
                chấm là bài nộp cuối.
              </p>
            </>
          )}
        </HandedIn>
      ) : (
        <section className="card">
          <h2>Bài làm của em</h2>
          <p>
            {inClass
              ? 'Em chưa nộp bài này và bài đã đóng, không nhận bài nữa.'
              : 'Em không còn học lớp này nên không nộp được bài.'}
          </p>
        </section>
      )}
    </div>
  )
}

function Grade({ work: { score, feedback, gradedBy }, maxScore }: { work: OwnWork; maxScore: number }) {
  return (
    <section className="card">
      <h2>Điểm</h2>
      <p className="score">
        <strong>{score !== null && formatScore(score)}</strong> / {maxScore}
      </p>
      {feedback && (
        <>
          <h3>Lời phê</h3>
          <p className="long-text">{feedback}</p>
        </>
      )}
      <p className="muted">Người chấm: {gradedBy}</p>
    </section>
  )
}

function HandedIn({ work, children }: { work: OwnWork; children?: ReactNode }) {
  const { submittedAt, minutesLate, attemptNo, content, files } = work
  return (
    <section className="card">
      <h2>Bài em đã nộp</h2>
      <p className="muted">
        Nộp {formatDateTime(submittedAt)}, {punctuality(minutesLate)}
        {attemptNo > 1 && `, lần nộp thứ ${attemptNo}`}.
      </p>
      {content && <p className="long-text">{content}</p>}
      {files.length > 0 && <FileList files={files} />}
      {children}
    </section>
  )
}
