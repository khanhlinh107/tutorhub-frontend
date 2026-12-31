import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { QueryState } from '../../components/QueryState'
import type { Student } from '../students/api'
import { myStudents } from './api'

/** Everything in the portal belongs to one profile, so it is looked up first. */
export function ForMyStudent({ children }: { children: (student: Student) => ReactNode }) {
  return (
    <QueryState query={useQuery(myStudents)} empty="Chưa có hồ sơ nào được liên kết. Hãy liên hệ lớp học.">
      {([student]) => children(student)}
    </QueryState>
  )
}
