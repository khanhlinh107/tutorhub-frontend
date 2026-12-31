import { useSyncExternalStore } from 'react'

// Below this width the sidebar would leave too little room; index.css uses the same number.
const QUERY = '(max-width: 899px)'

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia?.(QUERY)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

export const useIsPhone = () => useSyncExternalStore(subscribe, () => window.matchMedia?.(QUERY).matches ?? false)
