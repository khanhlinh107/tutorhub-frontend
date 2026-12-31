import type { ReactNode } from 'react'

export interface Stat {
  label: string
  value: ReactNode
  note?: ReactNode
  tone?: 'ok' | 'error'
}

/** A row of headline numbers. */
export function Stats({ items }: { items: Stat[] }) {
  return (
    <dl className="card stats">
      {items.map(({ label, value, note, tone }) => (
        <div key={label}>
          <dt className="muted">{label}</dt>
          <dd className={tone && `is-${tone}`}>{value}</dd>
          {note && <dd className="muted">{note}</dd>}
        </div>
      ))}
    </dl>
  )
}
