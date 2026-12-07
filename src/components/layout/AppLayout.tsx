import { Link, Outlet } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LeafIcon } from '../icons'
import s from './AppLayout.module.css'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Navigation } from './Navigation'
import { routes } from './navItems'
import { ThemeToggle } from './ThemeToggle'

export function AppLayout() {
  const { t } = useTranslation()

  return (
    <div className={s.shell}>
      <a className={s.skipLink} href="#main">
        {t('app.skipToContent')}
      </a>

      <header className={s.header}>
        <Link to={routes.energyMix} className={s.brand}>
          <LeafIcon className={s.brandIcon} />
          <span className={s.brandText}>
            <span className={s.brandName}>{t('app.name')}</span>
            <span className={s.brandTagline}>{t('app.tagline')}</span>
          </span>
        </Link>
        <div className={s.controls}>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <Navigation variant="sidebar" />

      <main id="main" className={s.main} tabIndex={-1}>
        <Outlet />
      </main>

      <Navigation variant="bottom" />
    </div>
  )
}
