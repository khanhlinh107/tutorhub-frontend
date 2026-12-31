import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Field, SelectField } from '../../components/Field'
import { WEEKDAYS, type DayOfWeek } from '../../lib/dates'
import { readForm, today } from '../../lib/form'
import { scheduleApi, type ScheduleResult, type WeeklySchedule } from './api'
import { BookingForm } from './BookingForm'
import { useRefreshLessons } from './useRefreshLessons'

interface FormProps {
  onDone: (message: string) => void
  onClose: () => void
}

function useWeeklyChange<T>(mutationFn: (input: T) => Promise<ScheduleResult>, onDone: FormProps['onDone']) {
  const refresh = useRefreshLessons()
  return useMutation({
    mutationFn,
    onSuccess: async ({ created, removed, kept }) => {
      await refresh()
      const parts = [
        created > 0 && `tạo ${created} buổi học`,
        removed > 0 && `bỏ ${removed} buổi theo lịch cũ`,
        kept > 0 && `giữ nguyên ${kept} buổi đã điểm danh, đã đổi hoặc có học bù`,
      ].filter(Boolean)
      onDone(parts.length > 0 ? `Đã ${parts.join(', ')}.` : 'Đã lưu lịch.')
    },
  })
}

export function NewWeeklyForm({ classId, onDone, onClose }: FormProps & { classId: string }) {
  const [days, setDays] = useState<DayOfWeek[]>([])
  const create = useWeeklyChange(scheduleApi.createWeekly, onDone)
  return (
    <BookingForm
      classId={classId}
      submitLabel="Tạo lịch"
      pending={create.isPending}
      error={create.error}
      onSubmit={({ from, to }, booking) => create.mutate({ classId, daysOfWeek: days, from, to, ...booking })}
      onClose={onClose}
    >
      <fieldset>
        <legend>Học vào</legend>
        <div className="weekday-chips">
          {WEEKDAYS.map(({ value, label, short }, index) => (
            <label key={value}>
              <input
                type="checkbox"
                aria-label={label}
                checked={days.includes(value)}
                onChange={(event) =>
                  setDays(event.target.checked ? [...days, value] : days.filter((day) => day !== value))
                }
                // "At least one" is not something a checkbox group can require by itself.
                ref={(input) => {
                  if (index === 0) {
                    input?.setCustomValidity(days.length > 0 ? '' : 'Hãy chọn ít nhất một ngày trong tuần.')
                  }
                }}
              />
              <span>{short}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <Field label="Từ ngày" name="from" type="date" required defaultValue={today()} />
        <Field label="Đến ngày" name="to" type="date" required />
      </div>
    </BookingForm>
  )
}

/** The first day a change may apply to: the past keeps the lessons that were planned. */
const firstDay = (schedule: WeeklySchedule) => (schedule.from > today() ? schedule.from : today())

export function ChangeWeeklyForm({
  classId,
  schedule,
  onDone,
  onClose,
}: FormProps & { classId: string; schedule: WeeklySchedule }) {
  const change = useWeeklyChange(scheduleApi.updateWeekly, onDone)
  return (
    <BookingForm
      classId={classId}
      initial={schedule}
      submitLabel="Lưu thay đổi"
      pending={change.isPending}
      error={change.error}
      onSubmit={({ from, dayOfWeek }, booking) =>
        change.mutate({ id: schedule.id, from, change: { dayOfWeek: dayOfWeek as DayOfWeek, ...booking } })
      }
      onClose={onClose}
    >
      <p className="muted">Buổi đã điểm danh, đã dời, đã hủy hoặc có học bù được giữ nguyên.</p>
      <div className="field-row">
        <Field
          label="Áp dụng từ ngày"
          name="from"
          type="date"
          required
          max={schedule.to}
          defaultValue={firstDay(schedule)}
        />
        <SelectField label="Học vào" name="dayOfWeek" defaultValue={schedule.dayOfWeek}>
          {WEEKDAYS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
    </BookingForm>
  )
}

export function StopWeeklyForm({ schedule, onDone, onClose }: FormProps & { schedule: WeeklySchedule }) {
  const stop = useWeeklyChange(scheduleApi.updateWeekly, onDone)
  return (
    <form onSubmit={(event) => stop.mutate({ id: schedule.id, from: readForm(event).from })}>
      <Field
        label="Không còn học từ ngày"
        name="from"
        type="date"
        required
        max={schedule.to}
        defaultValue={firstDay(schedule)}
        hint="Các buổi từ ngày này trở đi sẽ bị xóa khỏi lịch, trừ buổi đã điểm danh hoặc có học bù."
      />
      <ErrorAlert error={stop.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn btn-danger" disabled={stop.isPending}>
          Dừng lịch
        </button>
      </div>
    </form>
  )
}
