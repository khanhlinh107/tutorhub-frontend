import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { Field } from '../../components/Field'
import { monthNumber } from '../../lib/dates'
import { today } from '../../lib/form'
import { useIsPhone } from '../../lib/useIsPhone'
import { STATUSES, statusOf, type AttendanceRecord, type AttendanceSheet, type SheetRow } from './api'
import { changesSaved, initialMarks, toRecords, withStatus, type Mark, type Marks } from './marks'

/** Marks a whole class. The parent shows a new sheet after every save, so the marks start from what was saved. */
export function Sheet({
  sheet: { session, students },
  pending,
  issuedMonth,
  onSave,
}: {
  sheet: AttendanceSheet
  pending: boolean
  /** The month of this lesson when its tuition was already issued. */
  issuedMonth?: string
  onSave: (records: AttendanceRecord[], reason?: string) => void
}) {
  const [marks, setMarks] = useState<Marks>(() => initialMarks(students))
  const [touched, setTouched] = useState(false)
  const [reason, setReason] = useState('')
  const isPhone = useIsPhone()
  const needsReason = session.date < today() && changesSaved(students, marks)
  useLeaveWarning(touched && !pending)

  const change = (enrollmentId: string, mark: Mark) => {
    setTouched(true)
    setMarks((previous) => ({ ...previous, [enrollmentId]: mark }))
  }
  const counts = STATUSES.map((status) => ({
    ...status,
    count: Object.values(marks).filter((mark) => mark.status === status.value).length,
  }))

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSave(toRecords(marks), needsReason ? reason.trim() : undefined)
      }}
    >
      <div className="card attendance-summary">
        <dl>
          {counts.map(({ value, label, tone, count }) => (
            <div key={value}>
              <dd className={`tone-${tone}`}>{count}</dd>
              <dt>{label}</dt>
            </div>
          ))}
        </dl>
        <p className="muted">Mọi em được đặt sẵn là có mặt. Chỉ cần bấm em vắng hoặc đi muộn.</p>
      </div>
      <ol className="card attendance-rows">
        {students.map((row, index) => (
          <Row
            key={row.enrollmentId}
            number={index + 1}
            row={row}
            mark={marks[row.enrollmentId]}
            isPhone={isPhone}
            onChange={(mark) => change(row.enrollmentId, mark)}
          />
        ))}
      </ol>
      <div className="save-bar">
        {needsReason && (
          <Field
            label="Lý do sửa"
            required
            maxLength={300}
            autoComplete="off"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            hint={
              issuedMonth
                ? `Phiếu học phí tháng ${monthNumber(issuedMonth)} đã phát hành. Phần chênh lệch được cộng hoặc trừ vào phiếu kỳ sau.`
                : 'Buổi học của ngày trước. Lý do được ghi vào lịch sử sửa.'
            }
          />
        )}
        <span className="muted" role="status">
          {counts.map(({ short, count }) => `${count} ${short.toLowerCase()}`).join(', ')}
        </span>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? 'Đang lưu…' : session.status === 'HELD' ? 'Lưu thay đổi' : 'Lưu điểm danh'}
        </button>
      </div>
    </form>
  )
}

function Row({
  number,
  row,
  mark,
  isPhone,
  onChange,
}: {
  number: number
  row: SheetRow
  mark: Mark
  isPhone: boolean
  onChange: (mark: Mark) => void
}) {
  // A phone has no room for four choices per student; the row opens when it is tapped.
  const [open, setOpen] = useState(false)
  const status = statusOf(mark.status)
  return (
    <li>
      <span className="muted">{number}</span>
      <div className="attendance-name">
        <strong>{row.fullName}</strong>
        {mark.status === 'LATE' ? (
          <label className="muted">
            Muộn
            <input
              type="number"
              min={1}
              max={300}
              inputMode="numeric"
              aria-label={`Số phút ${row.fullName} đi muộn`}
              value={mark.lateMinutes}
              onChange={(event) => onChange({ ...mark, lateMinutes: event.target.value })}
            />
            phút
          </label>
        ) : mark.status === 'PRESENT' ? (
          row.previous && <small className="muted">Buổi trước {statusOf(row.previous).label.toLowerCase()}</small>
        ) : (
          <input
            type="text"
            maxLength={300}
            autoComplete="off"
            placeholder="Ví dụ: mẹ báo ốm"
            aria-label={`Ghi chú cho ${row.fullName}`}
            value={mark.note}
            onChange={(event) => onChange({ ...mark, note: event.target.value })}
          />
        )}
      </div>
      {isPhone && !open ? (
        <button
          type="button"
          className={`chip tone-${status.tone}`}
          aria-label={`${row.fullName}: ${status.label}. Chạm để đổi`}
          onClick={() => setOpen(true)}
        >
          {status.short}
        </button>
      ) : (
        <fieldset className="segments">
          <legend>{row.fullName}</legend>
          {STATUSES.map(({ value, label, short, tone }) => (
            <label key={value} className={mark.status === value ? `tone-${tone}` : undefined}>
              <input
                type="radio"
                name={row.enrollmentId}
                aria-label={label}
                checked={mark.status === value}
                onChange={() => {
                  onChange(withStatus(mark, value))
                  setOpen(false)
                }}
              />
              {short}
            </label>
          ))}
        </fieldset>
      )}
    </li>
  )
}

/** Marks of a whole class are easy to lose by tapping a menu item. */
function useLeaveWarning(active: boolean) {
  const blocker = useBlocker(active)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Bạn chưa lưu điểm danh. Rời trang này?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])
  useEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}
