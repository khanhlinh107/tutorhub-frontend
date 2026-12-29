import { useState } from 'react'

/** Email links carry the one-time token after '#', so it never reaches a server log. */
export function useLinkToken(): string | null {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token'))
  return token
}
