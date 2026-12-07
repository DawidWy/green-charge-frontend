import { useTranslation } from 'react-i18next'

import { useTheme } from '../../theme/ThemeContext'
import { MoonIcon, SunIcon } from '../icons'
import s from './ThemeToggle.module.css'

export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const label = theme === 'dark' ? t('settings.themeLight') : t('settings.themeDark')

  return (
    <button type="button" className={s.iconButton} onClick={toggleTheme} aria-label={label} title={label}>
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
