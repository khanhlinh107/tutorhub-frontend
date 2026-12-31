import { useQuery } from '@tanstack/react-query'
import { waitingWork } from '../features/assignments/api'
import type { Me } from '../features/auth/api'
import { gradesWork } from '../features/organization/api'
import { bankTransfers } from '../features/payments/api'
import { myStudents, studentAssignments } from '../features/portal/api'
import { pendingRegistrations } from '../features/registrations/api'

/** How much waits behind each menu item. */
export function useMenuCounts(me: Me | null): Record<string, number | undefined> {
  const isOwner = me?.role === 'OWNER'
  const isStudent = me?.role === 'STUDENT'
  const registrations = useQuery({ ...pendingRegistrations, enabled: isOwner })
  const transfers = useQuery({ ...bankTransfers('PENDING'), enabled: isOwner, select: ({ counts }) => counts.PENDING })
  const toGrade = useQuery({
    ...waitingWork,
    enabled: gradesWork(me),
    select: (items) => items.reduce((sum, { waiting }) => sum + waiting, 0),
  })
  const student = useQuery({ ...myStudents, enabled: isStudent }).data?.at(0)
  const homework = useQuery({
    ...studentAssignments(student?.id ?? ''),
    enabled: isStudent && student !== undefined,
    select: (items) => items.filter(({ state }) => state === 'TODO').length,
  })
  return {
    '/registrations': registrations.data,
    '/payments': transfers.data,
    '/assignments': toGrade.data,
    '/my/homework': homework.data,
  }
}
