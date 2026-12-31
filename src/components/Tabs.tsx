import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useLocation, type LinkProps } from 'react-router-dom'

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

/** A tab that changes a filter in the address and stays on the page. */
export function FilterTab({ active, ...link }: { active: boolean } & Pick<LinkProps, 'to' | 'onClick' | 'children'>) {
  return (
    <Link
      {...link}
      replace
      preventScrollReset
      className={active ? 'active' : undefined}
      aria-current={active ? 'true' : undefined}
    />
  )
}
