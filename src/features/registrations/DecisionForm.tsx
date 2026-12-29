import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert, WarningAlert } from '../../components/Alert'
import { Field, TextAreaField } from '../../components/Field'
import { getErrorCode } from '../../lib/api/client'
import { formatDate, today } from '../../lib/form'
import { registrationApi, type Decision, type Registration, type StudentMatch } from './api'

const NEW_STUDENT = 'new'

const describeMatch = (match: StudentMatch) =>
  [
    match.dateOfBirth ? `sinh ${formatDate(match.dateOfBirth)}` : 'chưa có ngày sinh',
    match.sameContact && 'cùng email phụ huynh',
    match.inClass && 'đang học lớp này',
    match.status === 'ARCHIVED' && 'hồ sơ đã lưu trữ',
  ]
    .filter(Boolean)
    .join(' · ')

/** Approving asks which student it is when the name is already known, so nobody gets two profiles. */
export function DecisionForm({
  item,
  onDone,
  onAlreadyDecided,
}: {
  item: Registration
  onDone: (result: Registration) => void
  /** The request leaves the list, and this form with it, so the page has to explain why. */
  onAlreadyDecided: () => void
}) {
  const queryClient = useQueryClient()
  const [choice, setChoice] = useState<string>()
  const [startDate, setStartDate] = useState(today())
  const [note, setNote] = useState('')
  const decide = useMutation({
    mutationFn: registrationApi.decide,
    onSuccess: (result) => onDone(result),
    onError: (error) => {
      if (getErrorCode(error) === 'REGISTRATION_DECIDED') onAlreadyDecided()
    },
    // After a refusal the list shows what changed: a new namesake, a full class or a decision from another tab.
    onSettled: () =>
      Promise.all(
        [['registrations'], ['class'], ['classes'], ['students'], ['student'], ['guardians']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
  const full = item.freePlaces === 0
  const mustChoose = item.matches.length > 0
  const send = (decision: Decision) =>
    decide.mutate({
      id: item.id,
      decision,
      note: note.trim() || undefined,
      ...(decision === 'APPROVE' && {
        startDate,
        ...(mustChoose && (choice === NEW_STUDENT ? { confirmNew: true } : { studentId: choice })),
      }),
    })

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        send('APPROVE')
      }}
    >
      {full && <WarningAlert>Lớp {item.className} đã đầy. Hãy cho chờ chỗ hoặc tăng sĩ số của lớp.</WarningAlert>}
      {mustChoose && (
        <fieldset>
          <legend>Đã có học sinh trùng tên. Đây là ai?</legend>
          {item.matches.map((match) => (
            <label key={match.id} className="choice">
              <input
                type="radio"
                name={`student-${item.id}`}
                required
                disabled={match.inClass || match.status === 'ARCHIVED'}
                checked={choice === match.id}
                onChange={() => setChoice(match.id)}
              />
              <span>
                {match.fullName} ({match.code})<small className="muted">{describeMatch(match)}</small>
              </span>
            </label>
          ))}
          <label className="choice">
            <input
              type="radio"
              name={`student-${item.id}`}
              required
              checked={choice === NEW_STUDENT}
              onChange={() => setChoice(NEW_STUDENT)}
            />
            <span>Học sinh khác, tạo hồ sơ mới</span>
          </label>
        </fieldset>
      )}
      <Field
        label="Ngày vào học"
        type="date"
        required
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
      />
      <TextAreaField
        label="Lời nhắn cho phụ huynh"
        rows={2}
        maxLength={500}
        hint="Không bắt buộc. Được gửi kèm kết quả qua email."
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <ErrorAlert error={decide.error} />
      <div className="actions">
        <button type="submit" className="btn" disabled={decide.isPending || full}>
          Duyệt và ghi danh
        </button>
        {item.status === 'PENDING' && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={decide.isPending}
            onClick={() => send('WAITLIST')}
          >
            Cho chờ chỗ
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          disabled={decide.isPending}
          onClick={() => {
            if (window.confirm(`Từ chối đăng ký của ${item.studentName}? Phụ huynh sẽ nhận email báo kết quả.`)) {
              send('REJECT')
            }
          }}
        >
          Từ chối
        </button>
      </div>
    </form>
  )
}
