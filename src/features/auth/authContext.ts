import { createContext, useContext } from 'react'
import type { Me } from './api'

export interface AuthContextValue {
  status: 'loading' | 'anonymous' | 'authenticated' | 'offline'
  me: Me | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  switchOrganization: (membershipId: string) => Promise<void>
  /** Reloads the profile after the organization changed. */
  reload: () => Promise<void>
  /** Tries to restore the session again after a connection error. */
  retry: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
