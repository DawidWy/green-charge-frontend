import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import { useChargers, type Charger } from '../api'
import { BookingPanel } from '../components/chargers/BookingPanel'
import { ChargerList } from '../components/chargers/ChargerList'
import { CalendarIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { QueryState } from '../components/QueryState'
import { Skeleton } from '../components/Skeleton'
import { initialBooking, reservationEnd, ukDateTimeToInstant } from '../lib/booking'
import { useUkTime } from '../lib/useUkTime'
import page from '../styles/page.module.css'
import s from './ChargersPage.module.css'

export function ChargersPage() {
  const { t } = useTranslation()
  const time = useUkTime()
  const [searchParams, setSearchParams] = useSearchParams()
  const chargersQuery = useChargers()

  // Read once: `start` and `hours` come from the "book this window" link of the charging-window screen.
  const [initial] = useState(() => initialBooking(searchParams, Date.now()))
  const fromLink = searchParams.has('start')

  const chargerId = Number(searchParams.get('charger')) || undefined
  const selected = chargersQuery.data?.find((c) => c.id === chargerId)

  const select = (charger: Charger) => {
    setSearchParams(
      (params) => {
        params.set('charger', String(charger.id))
        return params
      },
      { replace: true },
    )
    // On phones the booking panel is below the list.
    requestAnimationFrame(() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const linkedStart = ukDateTimeToInstant(initial.date, initial.time)

  return (
    <section className={page.page}>
      <PageHeader title={t('pages.chargers.title')} description={t('pages.chargers.description')} />

      {fromLink && !selected && (
        <p className={s.linked}>
          <CalendarIcon width={16} height={16} />
          <span>
            {t('pages.chargers.fromWindow')}{' '}
            <strong>{time.labelled(time.range(linkedStart, reservationEnd(linkedStart, initial.hours)))}</strong>
          </span>
        </p>
      )}

      <QueryState
        query={chargersQuery}
        isEmpty={(data) => data.length === 0}
        empty={<p className="muted">{t('pages.chargers.noChargers')}</p>}
        skeleton={<Skeleton lines={3} height="5.5rem" />}
      >
        {(chargers) => <ChargerList chargers={chargers} selectedId={selected?.id} onSelect={select} />}
      </QueryState>

      {selected ? (
        <BookingPanel charger={selected} initial={initial} />
      ) : (
        chargersQuery.isSuccess && <p className="muted">{t('pages.chargers.pickCharger')}</p>
      )}
    </section>
  )
}
