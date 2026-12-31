import { MonthlyAttendance } from '../../features/attendance/MonthlyAttendance'
import { useStudyClass } from '../../features/classes/useStudyClass'

export function ClassAttendancePage() {
  return <MonthlyAttendance classId={useStudyClass().id} />
}
