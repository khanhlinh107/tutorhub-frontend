import type { ReactNode } from 'react'
import { getErrorMessage } from '../lib/api/client'

export function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p className="alert alert-error" role="alert">
      {getErrorMessage(error)}
    </p>
  )
}

/** Something the user should know before acting; not an error. */
export function WarningAlert({ children }: { children: ReactNode }) {
  return (
    <p className="alert alert-warn" role="status">
      {children}
    </p>
  )
}

export function SuccessAlert({ children }: { children: ReactNode }) {
  return (
    <p className="alert alert-ok" role="status">
      {children}
    </p>
  )
}
