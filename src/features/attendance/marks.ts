import type { AttendanceRecord, AttendanceStatus, SheetRow } from './api'

/** What the teacher has chosen for one student; kept as typed text until it is sent. */
export interface Mark {
  status: AttendanceStatus
  lateMinutes: string
  note: string
}

export type Marks = Record<string, Mark>

/** Everybody starts as present, so the teacher only touches the exceptions. */
export const initialMarks = (students: SheetRow[]): Marks =>
  Object.fromEntries(
    students.map((row) => [
      row.enrollmentId,
      { status: row.status ?? 'PRESENT', lateMinutes: row.lateMinutes?.toString() ?? '', note: row.note ?? '' },
    ]),
  )

/** Drops the details that no longer show, so nothing hidden is saved. */
export const withStatus = (mark: Mark, status: AttendanceStatus): Mark => ({
  status,
  lateMinutes: status === 'LATE' ? mark.lateMinutes : '',
  note: status.startsWith('ABSENT') ? mark.note : '',
})

export const toRecords = (marks: Marks): AttendanceRecord[] =>
  Object.entries(marks).map(([enrollmentId, { status, lateMinutes, note }]) => ({
    enrollmentId,
    status,
    lateMinutes: lateMinutes ? Number(lateMinutes) : undefined,
    note: note.trim() || undefined,
  }))

/** Whether a status that was saved before is different now. */
export function changesSaved(students: SheetRow[], marks: Marks): boolean {
  const before = initialMarks(students)
  return students.some(({ enrollmentId, status }) => {
    const [old, now] = [before[enrollmentId], marks[enrollmentId]]
    return (
      status !== null &&
      (old.status !== now.status || old.lateMinutes !== now.lateMinutes || old.note.trim() !== now.note.trim())
    )
  })
}
