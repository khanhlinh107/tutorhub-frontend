import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Dialog } from '../../components/Dialog'
import { TextAreaField } from '../../components/Field'
import { getErrorCode } from '../../lib/api/client'
import { formatDayMonth } from '../../lib/dates'
import { useIsPhone } from '../../lib/useIsPhone'
import { useLeaveWarning } from '../../lib/useLeaveWarning'
import { FilePicker } from '../files/FilePicker'
import { useUploads } from '../files/useUploads'
import { portalApi, studentAssignment, type StudentAssignmentDetail } from './api'
import { TaskCard } from './TaskCard'

/** Hands in work for the first time, or replaces it. */
export function HandInForm({
  studentId,
  assignment,
  onDone,
  onClose,
  onReload,
}: {
  studentId: string
  assignment: StudentAssignmentDetail
  onDone: () => void
  /** Back to the work that was handed in before; missing the first time. */
  onClose?: () => void
  onReload: () => void
}) {
  const { id, work, overdue, allowResubmit, dueAt } = assignment
  const [content, setContent] = useState(work?.content ?? '')
  const [touched, setTouched] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const uploads = useUploads(work?.files)
  const isPhone = useIsPhone()
  const queryClient = useQueryClient()
  const submit = useMutation({
    mutationFn: () =>
      portalApi.submit({
        assignmentId: id,
        content: content.trim() || null,
        fileIds: uploads.ids,
        previousAttempt: work?.attemptNo ?? 0,
      }),
    onSuccess: async (changed) => {
      onDone()
      await queryClient.invalidateQueries({ queryKey: ['portal', studentId, 'assignments'], exact: true })
      queryClient.setQueryData(studentAssignment(studentId, id).queryKey, changed)
    },
    onSettled: () => setConfirming(false),
  })
  useLeaveWarning(touched, 'Bài làm chưa được nộp. Rời trang này?')

  const isEmpty = content.trim() === '' && uploads.ids.length === 0
  const final = overdue || !allowResubmit
  const rule = overdue
    ? 'Đã quá hạn. Bài nộp bây giờ được ghi là nộp muộn.'
    : allowResubmit
      ? `Em nộp lại được tới ${dueAt.slice(11, 16)} ngày ${formatDayMonth(dueAt)}. Bài được chấm là bài nộp cuối.`
      : 'Em chỉ nộp được một lần. Hãy xem lại trước khi nộp.'
  return (
    <form
      onChange={() => setTouched(true)}
      onSubmit={(event) => {
        event.preventDefault()
        if (final) setConfirming(true)
        else submit.mutate()
      }}
    >
      <div className="halves">
        <TaskCard assignment={assignment} />
        <section className="card form-card">
          <h2>Bài làm của em</h2>
          <TextAreaField
            label="Lời giải (không bắt buộc nếu có tệp)"
            rows={6}
            maxLength={10_000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
          <FilePicker uploads={uploads} camera={isPhone} />
        </section>
      </div>
      <div className="save-bar">
        <ErrorAlert error={submit.error} />
        {getErrorCode(submit.error) === 'SUBMISSION_CHANGED' && (
          <button type="button" className="btn btn-secondary" onClick={onReload}>
            Xem bài đã nộp
          </button>
        )}
        <span className="muted" role="status">
          {uploads.notReady ?? (isEmpty ? 'Viết lời giải hoặc thêm ít nhất một tệp.' : rule)}
        </span>
        {onClose && (
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Bỏ qua
          </button>
        )}
        <button
          type="submit"
          className="btn"
          disabled={submit.isPending || isEmpty || uploads.notReady !== undefined}
        >
          {submit.isPending ? 'Đang nộp…' : work ? 'Nộp lại' : 'Nộp bài'}
        </button>
      </div>
      {confirming && (
        <Dialog title="Nộp bài?" onClose={() => setConfirming(false)}>
          <p className="muted">Nộp xong em không sửa được nữa. {overdue && 'Bài được ghi là nộp muộn.'}</p>
          <div className="actions">
            <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
              Xem lại
            </button>
            <button type="button" className="btn" disabled={submit.isPending} onClick={() => submit.mutate()}>
              {submit.isPending ? 'Đang nộp…' : 'Nộp bài'}
            </button>
          </div>
        </Dialog>
      )}
    </form>
  )
}
