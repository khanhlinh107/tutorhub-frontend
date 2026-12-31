import { useQueryClient } from '@tanstack/react-query'

/** Calendars, class timetables and monthly attendance show the same lessons. */
export function useRefreshLessons() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([['sessions'], ['class']].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}
