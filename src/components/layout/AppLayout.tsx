import { Link, Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LeafIcon } from '../icons'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Navigation } from './Navigation'
import { routes } from './navItems'
import { ThemeToggle } from './ThemeToggle'

export function AppLayout() {
  const { t } = useTranslation()

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        {t('app.skipToContent')}
      </a>

      <header className="app-header">
        <Link to={routes.energyMix} className="brand">
          <LeafIcon className="brand__icon" />
          <span className="brand__text">
            <span className="brand__name">{t('app.name')}</span>
            <span className="brand__tagline">{t('app.tagline')}</span>
          </span>
        </Link>
        <div className="app-header__controls">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <Navigation variant="sidebar" />

      <main id="main" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>

      <Navigation variant="bottom" />
    </div>
  )
}
