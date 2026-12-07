import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { routes } from '../components/layout/navItems'
import { PageHeader } from '../components/PageHeader'
import button from '../styles/button.module.css'
import page from '../styles/page.module.css'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <section className={page.page}>
      <PageHeader title={t('pages.notFound.title')} />
      <Link to={routes.energyMix} className={button.primary}>
        {t('pages.notFound.back')}
      </Link>
    </section>
  )
}
