import { useTranslation } from 'react-i18next'

import { PageHeader } from '../components/PageHeader'

export function ChargingWindowPage() {
  const { t } = useTranslation()

  return (
    <section className="page">
      <PageHeader title={t('pages.chargingWindow.title')} description={t('pages.chargingWindow.description')} />
    </section>
  )
}
