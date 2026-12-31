import { useOutletContext } from 'react-router-dom'
import type { Student } from '../students/api'

/** The profile whose lessons and homework the page shows. */
export const useMyStudent = () => useOutletContext<Student>()
