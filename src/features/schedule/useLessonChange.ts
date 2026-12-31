import { useMutation } from '@tanstack/react-query'
import type { Lesson } from './api'
import { useRefreshLessons } from './useRefreshLessons'

/** Changes one lesson, then refreshes every calendar and reports what happened. */
export function useLessonChange<T>(
  mutationFn: (input: T) => Promise<Lesson>,
  message: (lesson: Lesson) => string,
  onDone: (message: string) => void,
) {
  const refresh = useRefreshLessons()
  return useMutation({
    mutationFn,
    onSuccess: async (lesson) => {
      await refresh()
      onDone(message(lesson))
    },
  })
}
