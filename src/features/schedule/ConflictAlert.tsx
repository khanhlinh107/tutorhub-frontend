import { ErrorAlert } from '../../components/Alert'
import { getErrorDetails } from '../../lib/api/client'
import { formatDayMonth, WEEKDAYS } from '../../lib/dates'
import type { Conflict, ConflictDetails } from './api'
import { timeOf } from './describe'

export interface Suggestion {
  teacherId?: string
  roomId?: string
}

function describe({ kind, name, className, dayOfWeek, firstDate, count, ...time }: Conflict): string {
  const other = className ?? 'một lớp khác'
  const what = {
    ROOM: `${name}: ${other}`,
    TEACHER: `${name} đang dạy ${other}`,
    CLASS: `Lớp ${name} đã có buổi học`,
  }[kind]
  const day = WEEKDAYS.find(({ value }) => value === dayOfWeek)!.label
  const dates = count > 1 ? `trùng ${count} buổi, từ ${formatDayMonth(firstDate)}` : `ngày ${formatDayMonth(firstDate)}`
  return `${what}, ${day} ${timeOf(time)}, ${dates}`
}

/** Explains why a time cannot be booked and offers a teacher or room that is free for every lesson. */
export function ConflictAlert({ error, onUse }: { error: unknown; onUse: (suggestion: Suggestion) => void }) {
  const details = getErrorDetails<ConflictDetails>(error, 'SCHEDULE_CONFLICT')
  if (!details) return <ErrorAlert error={error} />

  const busy = (kind: Conflict['kind']) => details.conflicts.some((conflict) => conflict.kind === kind)
  const room = busy('ROOM') ? details.freeRooms[0] : undefined
  const teacher = busy('TEACHER') ? details.freeTeachers[0] : undefined
  // Changing only one of them would still leave the other conflict.
  const solved = !busy('CLASS') && !!room === busy('ROOM') && !!teacher === busy('TEACHER')
  return (
    <div>
      <div className="alert alert-error" role="alert">
        <strong>Giờ này bị trùng, chưa thể lưu</strong>
        <ul>
          {details.conflicts.map((conflict) => (
            <li key={`${conflict.kind} ${conflict.name} ${conflict.firstDate} ${conflict.startTime}`}>
              {describe(conflict)}
            </li>
          ))}
        </ul>
      </div>
      <div className="suggestion">
        {solved ? (
          <>
            <p className="muted">
              Gợi ý: {[room?.name, teacher?.fullName].filter(Boolean).join(' và ')} trống vào tất cả các buổi này.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onUse({ teacherId: teacher?.id, roomId: room?.id })}
            >
              Dùng gợi ý
            </button>
          </>
        ) : (
          <p className="muted">Hãy chọn giờ khác.</p>
        )}
      </div>
    </div>
  )
}
