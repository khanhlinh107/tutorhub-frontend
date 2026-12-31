import { useState, type ReactNode } from 'react'
import { ErrorAlert } from '../../components/Alert'
import { Field, TextAreaField } from '../../components/Field'
import { addDays, momentIn } from '../../lib/dates'
import { readForm, today } from '../../lib/form'
import { useLeaveWarning } from '../../lib/useLeaveWarning'
import { FilePicker } from '../files/FilePicker'
import { useUploads } from '../files/useUploads'
import type { AssignmentDetail, AssignmentInput } from './api'

export interface AssignmentDraft {
  details: AssignmentInput
  /** Left out when an assignment that was handed out keeps its status. */
  status?: 'DRAFT' | 'PUBLISHED'
  classId: string
}

/** Writes a new assignment, or changes one. A draft can be handed out from here. */
export function AssignmentForm({
  assignment,
  classField,
  save,
}: {
  assignment?: AssignmentDetail
  classField: ReactNode
  save: { mutate: (draft: AssignmentDraft) => void; isPending: boolean; error: unknown }
}) {
  const saved = assignment?.dueAt.slice(0, 16)
  const [dueAt, setDueAt] = useState(saved ?? `${addDays(today(), 7)}T21:00`)
  const [touched, setTouched] = useState(false)
  const uploads = useUploads(assignment?.files)
  const isDraft = !assignment || assignment.status === 'DRAFT'
  const graded = assignment?.students.some(({ work }) => work && work.score !== null) ?? false
  const disabled = save.isPending || uploads.notReady !== undefined
  useLeaveWarning(touched, 'Bài tập chưa được lưu. Rời trang này?')

  return (
    <form
      onChange={() => setTouched(true)}
      onSubmit={(event) => {
        const { title, description, maxScore, allowResubmit, classId } = readForm(event)
        if (!assignment && !classId) return // the classes are still loading, or there is none
        const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
        save.mutate({
          classId,
          status: isDraft ? (button?.value as 'DRAFT' | 'PUBLISHED') : undefined,
          details: {
            title,
            description: description || null,
            dueAt,
            maxScore: graded ? assignment!.maxScore : Number(maxScore),
            allowResubmit: allowResubmit !== undefined,
            fileIds: uploads.ids,
          },
        })
      }}
    >
      <div className="with-side">
        <section className="card form-card">
          <Field
            label="Tiêu đề"
            name="title"
            required
            pattern=".*\S.*"
            maxLength={200}
            autoComplete="off"
            defaultValue={assignment?.title}
          />
          <TextAreaField
            label="Yêu cầu"
            name="description"
            rows={6}
            maxLength={5000}
            placeholder="Ví dụ: làm bài 1 đến bài 4, chụp rõ từng trang."
            defaultValue={assignment?.description ?? undefined}
          />
          <div>
            <h2>Tệp đính kèm</h2>
            <FilePicker uploads={uploads} />
          </div>
        </section>
        <section className="card form-card">
          {classField}
          <Field
            label="Hạn nộp"
            type="datetime-local"
            required
            // A typo can still be corrected after the deadline, as long as the deadline stays.
            min={isDraft || dueAt !== saved ? momentIn(0) : undefined}
            max={momentIn(365)}
            value={dueAt}
            onChange={(event) => setDueAt(event.target.value)}
          />
          <Field
            label="Thang điểm"
            name="maxScore"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={100}
            disabled={graded}
            defaultValue={assignment?.maxScore ?? 10}
            hint={graded ? 'Đã có bài được chấm nên không đổi được.' : undefined}
          />
          <label className="choice">
            <input type="checkbox" name="allowResubmit" defaultChecked={assignment?.allowResubmit ?? true} />
            <span>
              Cho nộp lại
              <small className="muted">Học sinh sửa và nộp lại được tới hạn, nếu điểm chưa công bố.</small>
            </span>
          </label>
        </section>
      </div>
      <div className="save-bar">
        <ErrorAlert error={save.error} />
        <span className="muted" role="status">
          {uploads.notReady}
        </span>
        {isDraft ? (
          <>
            <button type="submit" value="DRAFT" className="btn btn-secondary" disabled={disabled}>
              Lưu bản nháp
            </button>
            <button type="submit" value="PUBLISHED" className="btn" disabled={disabled}>
              {save.isPending ? 'Đang lưu…' : 'Giao bài'}
            </button>
          </>
        ) : (
          <button type="submit" className="btn" disabled={disabled}>
            {save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        )}
      </div>
    </form>
  )
}
