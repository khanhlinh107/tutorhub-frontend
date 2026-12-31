import { useQuery } from '@tanstack/react-query'
import { WarningAlert } from '../../components/Alert'
import { useAuth } from '../../features/auth/authContext'
import { classApi, freePlaces } from '../../features/classes/api'
import { EnrollForm } from '../../features/classes/EnrollForm'
import { Roster } from '../../features/classes/Roster'
import { useStudyClass } from '../../features/classes/useStudyClass'

export function ClassStudentsPage() {
  const { me } = useAuth()
  const item = useStudyClass()
  const enrollments = useQuery({
    queryKey: ['class', item.id, 'enrollments'],
    queryFn: () => classApi.enrollments(item.id),
  })
  const isOwner = me?.role === 'OWNER'
  const canEnroll = isOwner && item.status !== 'CLOSED'
  return (
    <>
      {canEnroll && freePlaces(item) === 0 && (
        <WarningAlert>
          Lớp đã đầy ({item.activeStudents}/{item.capacity}). Hãy tăng sĩ số hoặc rút bớt học sinh trước khi ghi danh
          thêm.
        </WarningAlert>
      )}
      {canEnroll && (
        <EnrollForm
          item={item}
          enrolledIds={(enrollments.data ?? []).filter((e) => e.status === 'ACTIVE').map((e) => e.studentId)}
        />
      )}
      <Roster classId={item.id} query={enrollments} editable={isOwner} />
    </>
  )
}
