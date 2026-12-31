import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { SuccessAlert, WarningAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { QueryState } from '../../components/QueryState'
import { useStudyClass } from '../../features/classes/useStudyClass'
import { scheduleApi, type Lesson, type WeeklySchedule } from '../../features/schedule/api'
import { placeOf, timeOf } from '../../features/schedule/describe'
import { LessonDialog, StatusBadge } from '../../features/schedule/LessonDialog'
import { AddLessonForm } from '../../features/schedule/LessonForms'
import { LessonRow } from '../../features/schedule/LessonRow'
import { ChangeWeeklyForm, NewWeeklyForm, StopWeeklyForm } from '../../features/schedule/WeeklyForms'
import { addDays, formatDayMonth, WEEKDAYS, weekdayOf } from '../../lib/dates'
import { formatDate, today } from '../../lib/form'

const DAYS_AHEAD = 30

type Open =
  | { kind: 'weekly' }
  | { kind: 'extra' }
  | { kind: 'change' | 'stop'; schedule: WeeklySchedule }
  | { kind: 'lesson'; lesson: Lesson }

export function ClassSchedulePage() {
  const { id: classId, status } = useStudyClass()
  const [open, setOpen] = useState<Open>()
  const [message, setMessage] = useState<string>()
  const weekly = useQuery({ queryKey: ['class', classId, 'schedules'], queryFn: () => scheduleApi.weekly(classId) })
  const upcoming = useQuery({
    queryKey: ['sessions', 'class', classId],
    queryFn: () => scheduleApi.lessons({ from: today(), to: addDays(today(), DAYS_AHEAD), classId }),
  })
  const editable = status !== 'CLOSED'
  const close = () => setOpen(undefined)
  const form = {
    classId,
    onDone: (text: string) => {
      setMessage(text)
      close()
    },
    onClose: close,
  }
  const show = (next: Open) => {
    setMessage(undefined)
    setOpen(next)
  }

  return (
    <>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      {!editable && <WarningAlert>Lớp đã đóng nên không xếp lịch được. Hãy mở lại lớp trong phần Thiết lập.</WarningAlert>}
      <section className="card">
        <div className="card-header">
          <h2>Lịch lặp hằng tuần</h2>
          {editable && (
            <button type="button" className="btn" onClick={() => show({ kind: 'weekly' })}>
              Tạo lịch lặp
            </button>
          )}
        </div>
        <QueryState query={weekly} empty="Lớp chưa có lịch lặp.">
          {(schedules) => (
            <ul className="list">
              {schedules.map((schedule) => {
                const day = WEEKDAYS.find(({ value }) => value === schedule.dayOfWeek)!.label
                return (
                  <li key={schedule.id}>
                    <div>
                      <strong>
                        {day} · {timeOf(schedule)}
                      </strong>
                      <small className="muted">
                        {placeOf(schedule)} · {formatDate(schedule.from)} – {formatDate(schedule.to)}
                      </small>
                    </div>
                    {editable && (
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          aria-label={`Đổi lịch ${day}`}
                          onClick={() => show({ kind: 'change', schedule })}
                        >
                          Đổi lịch
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          aria-label={`Dừng lịch ${day}`}
                          onClick={() => show({ kind: 'stop', schedule })}
                        >
                          Dừng
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </QueryState>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Buổi học trong {DAYS_AHEAD} ngày tới</h2>
          {editable && (
            <button type="button" className="btn btn-secondary" onClick={() => show({ kind: 'extra' })}>
              Thêm buổi lẻ
            </button>
          )}
        </div>
        <QueryState query={upcoming} empty="Chưa có buổi học nào sắp tới.">
          {(lessons) => (
            <ul className="list">
              {lessons.map((lesson) => (
                <LessonRow
                  key={lesson.id}
                  lesson={lesson}
                  title={`${weekdayOf(lesson.date).label} ${formatDayMonth(lesson.date)}`}
                >
                  <StatusBadge lesson={lesson} />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    aria-label={`Mở buổi ${formatDayMonth(lesson.date)}`}
                    onClick={() => show({ kind: 'lesson', lesson })}
                  >
                    Mở
                  </button>
                </LessonRow>
              ))}
            </ul>
          )}
        </QueryState>
      </section>

      {open?.kind === 'weekly' && (
        <Dialog title="Tạo lịch lặp" onClose={close}>
          <NewWeeklyForm {...form} />
        </Dialog>
      )}
      {open?.kind === 'extra' && (
        <Dialog title="Thêm buổi lẻ" onClose={close}>
          <AddLessonForm {...form} />
        </Dialog>
      )}
      {open?.kind === 'change' && (
        <Dialog title="Đổi lịch lặp" onClose={close}>
          <ChangeWeeklyForm {...form} schedule={open.schedule} />
        </Dialog>
      )}
      {open?.kind === 'stop' && (
        <Dialog title="Dừng lịch lặp" onClose={close}>
          <StopWeeklyForm {...form} schedule={open.schedule} />
        </Dialog>
      )}
      {open?.kind === 'lesson' && <LessonDialog lesson={open.lesson} onDone={form.onDone} onClose={close} />}
    </>
  )
}
