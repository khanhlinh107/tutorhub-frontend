import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { waitingWork } from './api'

/** Work to grade on the first page. Without any there is nothing to show. */
export function WaitingWork() {
  const items = useQuery(waitingWork).data ?? []
  if (items.length === 0) return null
  return (
    <section className="card">
      <h2>Bài nộp chờ chấm</h2>
      <ul className="list">
        {items.map(({ assignmentId, title, className, waiting }) => (
          <li key={assignmentId}>
            <div>
              <strong>{title}</strong>
              <small className="muted">
                {className} · {waiting} bài chờ chấm
              </small>
            </div>
            <Link className="btn btn-secondary" to={`/assignments/${assignmentId}`} aria-label={`Chấm bài: ${title}`}>
              Chấm bài
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
