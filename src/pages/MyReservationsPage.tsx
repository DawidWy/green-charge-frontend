import { useTranslation } from 'react-i18next'

import { PageHeader } from '../components/PageHeader'

export function MyReservationsPage() {
  const { t } = useTranslation()

  return (
    <section className="page">
      <PageHeader title={t('pages.reservations.title')} description={t('pages.reservations.description')} />
    </section>
  )
}
