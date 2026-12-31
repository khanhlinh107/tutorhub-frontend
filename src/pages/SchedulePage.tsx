import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SuccessAlert, WarningAlert } from '../components/Alert'
import { Dialog } from '../components/Dialog'
import { SelectField } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { isLost, scheduleApi, type Lesson } from '../features/schedule/api'
import { ForClass } from '../features/schedule/ForClass'
import { LessonDialog } from '../features/schedule/LessonDialog'
import { AddLessonForm } from '../features/schedule/LessonForms'
import { WeekCalendar } from '../features/schedule/WeekCalendar'
import { WeekList } from '../features/schedule/WeekList'
import { NewWeeklyForm } from '../features/schedule/WeeklyForms'
import { addDays, formatDayMonth, isDay, weekStart } from '../lib/dates'
import { formatDate, today } from '../lib/form'
import { useIsPhone } from '../lib/useIsPhone'

type Open = { kind: 'weekly' } | { kind: 'extra' } | { kind: 'lesson'; id: string }

interface Choice {
  id: string
  name: string
}

/** Distinct choices for a filter, taken from the lessons of the week. */
const choices = (lessons: Lesson[], pick: (lesson: Lesson) => Choice | null) =>
  [...new Map(lessons.map(pick).flatMap((choice) => (choice ? [[choice.id, choice]] : []))).values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'vi'),
  )

const FILTERS: { key: string; label: string; all: string; pick: (lesson: Lesson) => Choice | null }[] = [
  { key: 'class', label: 'Lớp', all: 'Tất cả lớp', pick: ({ classId, className }) => ({ id: classId, name: className }) },
  {
    key: 'teacher',
    label: 'Giáo viên',
    all: 'Tất cả giáo viên',
    pick: ({ teacher }) => ({ id: teacher.id, name: teacher.fullName }),
  },
  { key: 'room', label: 'Phòng', all: 'Tất cả phòng', pick: ({ room }) => room },
]

export function SchedulePage() {
  const [params, setParams] = useSearchParams()
  const week = params.get('week')
  const monday = weekStart(isDay(week) ? week : today())
  const [open, setOpen] = useState<Open>()
  const [message, setMessage] = useState<string>()
  const isPhone = useIsPhone()
  const query = useQuery({
    queryKey: ['sessions', monday],
    queryFn: () => scheduleApi.lessons({ from: monday, to: addDays(monday, 6) }),
    placeholderData: keepPreviousData,
  })

  const setParam = (key: string, value: string) =>
    setParams(
      (previous) => {
        if (value) previous.set(key, value)
        else previous.delete(key)
        return previous
      },
      { replace: true, preventScrollReset: true },
    )
  const close = () => setOpen(undefined)
  const done = (text: string) => {
    setMessage(text)
    close()
  }
  const show = (next: Open) => {
    setMessage(undefined)
    setOpen(next)
  }

  const lessons = query.data ?? []
  const shown = lessons.filter((lesson) =>
    FILTERS.every(({ key, pick }) => !params.get(key) || pick(lesson)?.id === params.get(key)),
  )
  const cancelled = shown.filter((lesson) => lesson.status === 'CANCELLED').length
  const opened = open?.kind === 'lesson' && lessons.find((lesson) => lesson.id === open.id)
  const Week = isPhone ? WeekList : WeekCalendar

  return (
    <>
      <PageHeader
        title="Lịch học"
        note={`Tuần ${formatDayMonth(monday)} – ${formatDate(addDays(monday, 6))} · ${shown.length} buổi${
          cancelled > 0 ? `, ${cancelled} buổi bị hủy` : ''
        }`}
      >
        <button type="button" className="btn btn-secondary" onClick={() => show({ kind: 'extra' })}>
          Thêm buổi lẻ
        </button>
        <button type="button" className="btn" onClick={() => show({ kind: 'weekly' })}>
          Tạo lịch lặp
        </button>
      </PageHeader>

      <div className="field-row week-filters">
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={() => setParam('week', addDays(monday, -7))}>
            Tuần trước
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setParam('week', '')}>
            Tuần này
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setParam('week', addDays(monday, 7))}>
            Tuần sau
          </button>
        </div>
        {FILTERS.map(({ key, label, all, pick }) => {
          const found = choices(lessons, pick)
          const value = params.get(key) ?? ''
          return (
            (found.length > 1 || value) && (
              <SelectField key={key} label={label} value={value} onChange={(e) => setParam(key, e.target.value)}>
                <option value="">{all}</option>
                {/* A chosen class without lessons in this week stays selected. */}
                {value && !found.some((choice) => choice.id === value) && <option value={value}>Không có buổi</option>}
                {found.map((choice) => (
                  <option key={choice.id} value={choice.id}>
                    {choice.name}
                  </option>
                ))}
              </SelectField>
            )
          )
        })}
      </div>

      {message && <SuccessAlert>{message}</SuccessAlert>}
      <Loaded query={query}>
        {() => <Week monday={monday} lessons={shown} onOpen={(lesson) => show({ kind: 'lesson', id: lesson.id })} />}
      </Loaded>
      {shown.filter(isLost).map((lesson) => (
        <WarningAlert key={lesson.id}>
          Buổi {lesson.className} ngày {formatDayMonth(lesson.date)} đã hủy và chưa có buổi học bù. Không học bù thì
          buổi này không tính học phí.
        </WarningAlert>
      ))}

      {open?.kind === 'weekly' && (
        <Dialog title="Tạo lịch lặp" onClose={close}>
          <ForClass>{(classId) => <NewWeeklyForm classId={classId} onDone={done} onClose={close} />}</ForClass>
        </Dialog>
      )}
      {open?.kind === 'extra' && (
        <Dialog title="Thêm buổi lẻ" onClose={close}>
          <ForClass>{(classId) => <AddLessonForm classId={classId} onDone={done} onClose={close} />}</ForClass>
        </Dialog>
      )}
      {opened && <LessonDialog lesson={opened} onDone={done} onClose={close} />}
    </>
  )
}
