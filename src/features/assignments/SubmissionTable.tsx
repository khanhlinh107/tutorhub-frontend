import { Link } from 'react-router-dom'
import { momentOf, formatShortMoment } from '../../lib/dates'
import type { AssignmentDetail, Work } from './api'
import { formatDuration, formatScore } from './describe'

/** Everybody who should hand in work, with the way to grade it. */
export function SubmissionTable({ students }: Pick<AssignmentDetail, 'students'>) {
  if (students.length === 0) return <p className="card muted">Lớp chưa có học sinh nào học tới hạn nộp.</p>
  return (
    <div className="card row-table submission-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Học sinh</th>
            <th scope="col">Nộp lúc</th>
            <th scope="col" className="number">
              Lần nộp
            </th>
            <th scope="col">Tình trạng</th>
            <th scope="col" className="number">
              Điểm
            </th>
            <th scope="col">
              <span className="visually-hidden">Chấm</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map(({ studentId, code, fullName, work }) => (
            <tr key={studentId}>
              <th scope="row">
                {fullName}
                <small className="muted">{code}</small>
              </th>
              {work ? (
                <Handed work={work} fullName={fullName} />
              ) : (
                <>
                  <td className="wide-only">—</td>
                  <td className="number wide-only">—</td>
                  <td className="cell-state">
                    <span className="badge">Chưa nộp</span>
                  </td>
                  <td className="number wide-only">—</td>
                  <td className="wide-only" />
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Handed({ work: { id, attemptNo, submittedAt, minutesLate, score, gradePublished }, fullName }: { work: Work; fullName: string }) {
  const action = score === null ? 'Chấm' : 'Xem'
  return (
    <>
      <td className="cell-time">
        <span className="phone-only">Nộp </span>
        {formatShortMoment(momentOf(new Date(submittedAt)))}
      </td>
      <td className={`number cell-attempt ${attemptNo === 1 ? 'wide-only' : ''}`}>
        <span className="phone-only">Lần </span>
        {attemptNo}
      </td>
      <td className="cell-state">
        <span className={`badge ${minutesLate > 0 ? 'badge-warn' : 'badge-ok'}`}>
          {minutesLate > 0 ? 'Nộp muộn' : 'Đúng hạn'}
        </span>
        {minutesLate > 0 && <small className="muted">{formatDuration(minutesLate)}</small>}
      </td>
      <td className="number cell-score">
        {score === null ? (
          <span className="muted">
            <span className="wide-only">—</span>
            <span className="phone-only">Chưa chấm</span>
          </span>
        ) : (
          <>
            <strong>{formatScore(score)}</strong>
            {!gradePublished && <small className="muted">chưa công bố</small>}
          </>
        )}
      </td>
      <td className="number cell-action">
        <Link
          className={`btn btn-small ${score === null ? '' : 'btn-secondary'}`}
          to={`/submissions/${id}`}
          aria-label={`${action} bài của ${fullName}`}
        >
          {action}
        </Link>
      </td>
    </>
  )
}
