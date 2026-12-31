import { ErrorAlert } from '../../components/Alert'
import { Field } from '../../components/Field'
import { formatDayMonth } from '../../lib/dates'
import { readForm, today } from '../../lib/form'
import { scheduleApi, type Lesson, type Slot } from './api'
import { BookingForm } from './BookingForm'
import { useLessonChange } from './useLessonChange'

interface FormProps {
  onDone: (message: string) => void
  onClose: () => void
}

function SlotForm({
  classId,
  lesson,
  defaultDate,
  submitLabel,
  change,
  onClose,
}: {
  classId: string
  /** Time, teacher and room to start from. */
  lesson?: Lesson
  defaultDate?: string
  submitLabel: string
  change: { mutate: (slot: Slot) => void; isPending: boolean; error: unknown }
  onClose: () => void
}) {
  return (
    <BookingForm
      classId={classId}
      initial={lesson}
      submitLabel={submitLabel}
      pending={change.isPending}
      error={change.error}
      onSubmit={({ date }, booking) => change.mutate({ date, ...booking })}
      onClose={onClose}
    >
      <Field label="Ngày học" name="date" type="date" required defaultValue={defaultDate} />
    </BookingForm>
  )
}

export function AddLessonForm({ classId, onDone, onClose }: FormProps & { classId: string }) {
  const add = useLessonChange(
    (slot: Slot) => scheduleApi.addLesson({ classId, slot }),
    (lesson) => `Đã thêm buổi ${lesson.className} ngày ${formatDayMonth(lesson.date)}.`,
    onDone,
  )
  return (
    <SlotForm classId={classId} defaultDate={today()} submitLabel="Thêm buổi học" change={add} onClose={onClose} />
  )
}

export function MoveLessonForm({ lesson, onDone, onClose }: FormProps & { lesson: Lesson }) {
  const move = useLessonChange(
    (slot: Slot) => scheduleApi.updateLesson({ id: lesson.id, slot }),
    (moved) => `Đã đổi buổi ${moved.className}: ngày ${formatDayMonth(moved.date)}, ${moved.startTime}.`,
    onDone,
  )
  return (
    <SlotForm
      classId={lesson.classId}
      lesson={lesson}
      defaultDate={lesson.date}
      submitLabel="Lưu buổi học"
      change={move}
      onClose={onClose}
    />
  )
}

export function MakeupForm({ lesson, onDone, onClose }: FormProps & { lesson: Lesson }) {
  const add = useLessonChange(
    (slot: Slot) => scheduleApi.addMakeup({ id: lesson.id, slot }),
    (makeup) => `Đã xếp học bù ngày ${formatDayMonth(makeup.date)} cho buổi ${formatDayMonth(lesson.date)}.`,
    onDone,
  )
  return (
    <>
      <p className="muted">
        {lesson.status === 'CANCELLED' ? 'Học bù cho cả lớp. ' : 'Học bù cho các em vắng có phép. '}
        Buổi gốc được tính học phí một lần, buổi bù không tính thêm.
      </p>
      <SlotForm
        classId={lesson.classId}
        lesson={lesson}
        submitLabel="Lưu buổi học bù"
        change={add}
        onClose={onClose}
      />
    </>
  )
}

export function CancelLessonForm({ lesson, onDone, onClose }: FormProps & { lesson: Lesson }) {
  const cancel = useLessonChange(
    (reason: string) => scheduleApi.updateLesson({ id: lesson.id, status: 'CANCELLED', reason }),
    () => `Đã hủy buổi ${lesson.className} ngày ${formatDayMonth(lesson.date)}.`,
    onDone,
  )
  return (
    <form onSubmit={(event) => cancel.mutate(readForm(event).reason)}>
      <p className="muted">
        {lesson.makeupOf
          ? 'Đây là buổi học bù. Sau khi hủy, bạn có thể xếp buổi bù khác từ buổi gốc.'
          : 'Bạn có thể xếp học bù sau. Nếu không học bù, buổi này không tính học phí.'}
      </p>
      <Field label="Lý do" name="reason" maxLength={300} autoComplete="off" placeholder="Ví dụ: nghỉ Tết" />
      <ErrorAlert error={cancel.error} />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn btn-danger" disabled={cancel.isPending}>
          Hủy buổi học
        </button>
      </div>
    </form>
  )
}
