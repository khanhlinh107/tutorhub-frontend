import { useOutletContext } from 'react-router-dom'
import type { StudyClass } from './api'

/** The class whose tab is open. */
export const useStudyClass = () => useOutletContext<StudyClass>()
