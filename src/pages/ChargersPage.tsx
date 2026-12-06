import { useTranslation } from 'react-i18next'

import { PageHeader } from '../components/PageHeader'

export function ChargersPage() {
  const { t } = useTranslation()

  return (
    <section className="page">
      <PageHeader title={t('pages.chargers.title')} description={t('pages.chargers.description')} />
    </section>
  )
}
