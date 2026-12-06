import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'

import { navItems } from './navItems'

/** Sidebar on desktop, bottom tab bar on phones. Both are rendered; CSS shows the one that fits. */
export function Navigation({ variant }: { variant: 'sidebar' | 'bottom' }) {
  const { t } = useTranslation()

  return (
    <nav className={`nav nav--${variant}`} aria-label={t('nav.label')}>
      <ul className="nav__list">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} end className={({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`}>
              <Icon className="nav__icon" />
              <span className="nav__label">{t(labelKey)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
