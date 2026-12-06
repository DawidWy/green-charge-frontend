import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { routes } from '../components/layout/navItems'
import { PageHeader } from '../components/PageHeader'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <section className="page">
      <PageHeader title={t('pages.notFound.title')} />
      <Link to={routes.energyMix} className="button">
        {t('pages.notFound.back')}
      </Link>
    </section>
  )
}
