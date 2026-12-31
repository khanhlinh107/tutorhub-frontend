import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

/** Tabs that scroll sideways on a phone, with the open one in view. */
export function Tabs({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const { pathname, search } = useLocation()
  useEffect(() => {
    const nav = ref.current
    const active = nav?.querySelector<HTMLElement>('.active')
    if (nav && active) nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.clientWidth) / 2
  }, [pathname, search])
  return (
    <nav ref={ref} className="tabs" aria-label={label}>
      {children}
    </nav>
  )
}
