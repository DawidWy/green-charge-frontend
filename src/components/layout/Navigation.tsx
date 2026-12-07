import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import { cx } from '../../lib/cx'
import s from './Navigation.module.css'
import { navItems } from './navItems'

/** Sidebar on desktop, bottom tab bar on phones. Both are rendered; CSS shows the one that fits. */
export function Navigation({ variant }: { variant: 'sidebar' | 'bottom' }) {
  const { t } = useTranslation()

  return (
    <nav className={s[variant]} aria-label={t('nav.label')}>
      <ul className={s.list}>
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} end className={({ isActive }) => cx(s.link, isActive && s.active)}>
              <Icon className={s.icon} />
              <span>{t(labelKey)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
