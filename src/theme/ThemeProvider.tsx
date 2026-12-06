import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { applyTheme, readStoredTheme, storeTheme, systemTheme, type Theme } from './theme'
import { ThemeContext } from './ThemeContext'

/** Light/dark theme. Follows the system until the user picks one; the pick is kept in localStorage. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Theme | null>(readStoredTheme)
  const [system, setSystem] = useState<Theme>(systemTheme)
  const theme = stored ?? system

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystem(media.matches ? 'dark' : 'light')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => applyTheme(theme), [theme])

  const setTheme = useCallback((next: Theme) => {
    storeTheme(next)
    setStored(next)
  }, [])

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }),
    [theme, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
