import { Toaster as SonnerToaster } from 'sonner'

import { useMediaQuery } from '../hooks/useMediaQuery'
import { useTheme } from '../theme/ThemeContext'

/** App-wide toasts (sonner) in the current theme; above the bottom navigation on phones. */
export function Toaster() {
  const { theme } = useTheme()
  const isPhone = useMediaQuery('(max-width: 767px)')

  return (
    <SonnerToaster
      theme={theme}
      position={isPhone ? 'top-center' : 'bottom-right'}
      richColors
      closeButton
      toastOptions={{ className: 'toast' }}
    />
  )
}
