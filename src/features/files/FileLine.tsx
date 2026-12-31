import type { ReactNode } from 'react'
import { Icon } from '../../components/Icon'

/** One file with what is known about it; the children are what can be done with it. */
export function FileLine({ name, note, children }: { name: string; note: ReactNode; children?: ReactNode }) {
  return (
    <div className="file">
      <Icon name="file" />
      <div>
        <strong>{name}</strong>
        <small className="muted">{note}</small>
      </div>
      {children}
    </div>
  )
}
