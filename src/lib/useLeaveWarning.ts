import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

/**
 * Asks before what was typed gets lost by a menu item, the back button or a closed tab. A page that opens with a
 * message comes from saving, so nothing is lost on the way there.
 */
export function useLeaveWarning(active: boolean, question: string) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active &&
      // Other tabs and filters of the same page keep the form.
      currentLocation.pathname !== nextLocation.pathname &&
      !(nextLocation.state as { message?: string } | null)?.message,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(question)) blocker.proceed()
    else blocker.reset()
  }, [blocker, question])
  useEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}
