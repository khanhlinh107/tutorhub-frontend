import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { formatDayMonth, formatLongDay } from '../../lib/dates'
import { today } from '../../lib/form'
import { activeMakeups, scheduleApi, type Lesson } from './api'
import { placeOf, timeOf } from './describe'
import { hueOf } from './hue'
import { CancelLessonForm, MakeupForm, MoveLessonForm } from './LessonForms'
import { useLessonChange } from './useLessonChange'

type Mode = 'view' | 'move' | 'cancel' | 'makeup'

const TITLES: Record<Exclude<Mode, 'view'>, string> = {
  move: 'Đổi buổi học',
  cancel: 'Hủy buổi học',
  makeup: 'Xếp học bù',
}

/** One lesson and everything that can be done with it. */
export function LessonDialog({
  lesson,
  onDone,
  onClose,
}: {
  lesson: Lesson
  onDone: (message: string) => void
  onClose: () => void
}) {
  const [mode, setMode] = useState<Mode>('view')
  const back = () => setMode('view')
  const form = { lesson, onDone, onClose: back }
  return (
    <Dialog title={mode === 'view' ? lesson.className : `${TITLES[mode]}: ${lesson.className}`} onClose={onClose}>
      <LessonFacts lesson={lesson} />
      {mode === 'view' && <LessonActions lesson={lesson} onDone={onDone} onClose={onClose} onMode={setMode} />}
      {mode === 'move' && <MoveLessonForm {...form} />}
      {mode === 'cancel' && <CancelLessonForm {...form} />}
      {mode === 'makeup' && <MakeupForm {...form} />}
    </Dialog>
  )
}

export function StatusBadge({ lesson }: { lesson: Lesson }) {
  if (lesson.status === 'CANCELLED') return <span className="badge badge-error">Đã hủy</span>
  if (lesson.status === 'HELD') return <span className="badge badge-ok">Đã điểm danh</span>
  if (lesson.date <= today()) return <span className="badge badge-warn">Chưa điểm danh</span>
  return <span className="badge">Sắp học</span>
}

function LessonFacts({ lesson }: { lesson: Lesson }) {
  return (
    <>
      <p>
        <strong className={hueOf(lesson.subject)}>
          <span className="dot" />
          {formatLongDay(lesson.date)} · {timeOf(lesson)}
        </strong>
        <br />
        <span className="muted">{placeOf(lesson)}</span>
      </p>
      <p>
        <StatusBadge lesson={lesson} />
        {lesson.cancelReason && ` ${lesson.cancelReason}`}
      </p>
      {lesson.makeupOf && <p>Học bù cho buổi {formatDayMonth(lesson.makeupOf.date)}.</p>}
      {!lesson.makeupOf && lesson.originalDate !== lesson.date && (
        <p>Dời từ buổi {formatDayMonth(lesson.originalDate)}.</p>
      )}
      {activeMakeups(lesson).map((makeup) => (
        <p key={makeup.id}>
          {makeup.status === 'HELD' ? 'Đã học bù' : 'Học bù'} ngày {formatDayMonth(makeup.date)}.
        </p>
      ))}
    </>
  )
}

function LessonActions({
  lesson,
  onDone,
  onClose,
  onMode,
}: {
  lesson: Lesson
  onDone: (message: string) => void
  onClose: () => void
  onMode: (mode: Mode) => void
}) {
  const restore = useLessonChange(
    () => scheduleApi.updateLesson({ id: lesson.id, status: 'SCHEDULED' }),
    () => `Đã khôi phục buổi ${lesson.className} ngày ${formatDayMonth(lesson.date)}.`,
    onDone,
  )
  const { status } = lesson
  const makeups = activeMakeups(lesson)
  const canMakeUp = !lesson.makeupOf && status !== 'SCHEDULED' && makeups.every((makeup) => makeup.status === 'HELD')
  return (
    <div className="stacked-actions">
      {status !== 'CANCELLED' && lesson.date <= today() && (
        <Link className="btn" to={`/attendance/${lesson.id}`}>
          {status === 'HELD' ? 'Xem điểm danh' : 'Điểm danh'}
        </Link>
      )}
      {status === 'SCHEDULED' && (
        <button type="button" className="btn btn-secondary" onClick={() => onMode('move')}>
          Dời giờ, đổi giáo viên hoặc phòng
        </button>
      )}
      {canMakeUp && (
        <button type="button" className="btn btn-secondary" onClick={() => onMode('makeup')}>
          {status === 'CANCELLED' ? 'Xếp học bù' : 'Xếp học bù cho em vắng có phép'}
        </button>
      )}
      {status === 'CANCELLED' && makeups.length === 0 && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={restore.isPending}
          onClick={() => restore.mutate(undefined)}
        >
          Khôi phục buổi học
        </button>
      )}
      {status === 'SCHEDULED' && (
        <button type="button" className="btn btn-danger" onClick={() => onMode('cancel')}>
          Hủy buổi này
        </button>
      )}
      <ErrorAlert error={restore.error} />
      <button type="button" className="btn btn-secondary" onClick={onClose}>
        Đóng
      </button>
    </div>
  )
}
