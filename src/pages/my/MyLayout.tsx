import { Outlet } from 'react-router-dom'
import { ForMyStudent } from '../../features/portal/ForMyStudent'

export function MyLayout() {
  return <ForMyStudent>{(student) => <Outlet context={student} />}</ForMyStudent>
}
