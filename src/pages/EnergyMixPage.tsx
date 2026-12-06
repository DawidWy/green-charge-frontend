import { useTranslation } from 'react-i18next'

import { PageHeader } from '../components/PageHeader'

export function EnergyMixPage() {
  const { t } = useTranslation()

  return (
    <section className="page">
      <PageHeader title={t('pages.energyMix.title')} description={t('pages.energyMix.description')} />
    </section>
  )
}
