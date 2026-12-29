import { Field } from '../../components/Field'
import type { StudyClass } from './api'

export function ClassFields({ item }: { item?: StudyClass }) {
  return (
    <>
      <Field label="Tên lớp" name="name" required maxLength={120} autoComplete="off" defaultValue={item?.name} />
      <Field label="Môn học" name="subject" required maxLength={80} autoComplete="off" defaultValue={item?.subject} />
      <Field
        label="Sĩ số tối đa"
        name="capacity"
        type="number"
        required
        min={Math.max(1, item?.activeStudents ?? 1)}
        max={1000}
        defaultValue={item?.capacity}
      />
    </>
  )
}
