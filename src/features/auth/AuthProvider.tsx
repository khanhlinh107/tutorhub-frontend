import { useQueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { refreshSession, setSession, setSessionEndHandler } from '../../lib/api/client'
import { authApi, type Me } from './api'
import { AuthContext, type AuthContextValue } from './authContext'

type State = Pick<AuthContextValue, 'status' | 'me'>

const ANONYMOUS: State = { status: 'anonymous', me: null }

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<State>({ status: 'loading', me: null })

  const show = useCallback((me: Me) => setState({ status: 'authenticated', me }), [])

  const end = useCallback(() => {
    setSession(null)
    queryClient.clear()
    setState(ANONYMOUS)
  }, [queryClient])

  const restore = useCallback(async () => {
    try {
      await refreshSession()
      show(await authApi.me())
    } catch (error) {
      // Without an answer from the server we do not know whether the session is still valid.
      const offline = error instanceof AxiosError && (!error.response || error.response.status >= 500)
      setState(offline ? { status: 'offline', me: null } : ANONYMOUS)
    }
  }, [show])

  useEffect(() => {
    setSessionEndHandler(end)
    // oxlint-disable-next-line react/set-state-in-effect -- state changes only after the server answers
    void restore()
  }, [end, restore])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login: async (email, password) => {
        setSession(await authApi.login(email, password))
        queryClient.clear()
        show(await authApi.me())
      },
      logout: async () => {
        await authApi.logout()
        end()
      },
      switchOrganization: async (membershipId) => {
        setSession(await authApi.switchOrganization(membershipId))
        // Cached data belongs to the previous organization.
        queryClient.clear()
        show(await authApi.me())
      },
      reload: async () => show(await authApi.me()),
      retry: () => {
        setState({ status: 'loading', me: null })
        void restore()
      },
    }),
    [state, queryClient, show, end, restore],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
