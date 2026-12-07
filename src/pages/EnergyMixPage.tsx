import { addDays } from 'date-fns'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useEnergyMix, useIntervals, type EnergyMix, type Interval } from '../api'
import { CleanShareChart } from '../components/energy/CleanShareChart'
import { DayMixCard, type RelativeDay } from '../components/energy/DayMixCard'
import { FuelLegend } from '../components/energy/FuelLegend'
import { FuelTable } from '../components/energy/FuelTable'
import { PageHeader } from '../components/PageHeader'
import { QueryState } from '../components/QueryState'
import { Skeleton } from '../components/Skeleton'
import { useNow } from '../hooks/useNow'
import { toUk, ukDateKey } from '../lib/time'
import { cx } from '../lib/cx'
import { useUkTime } from '../lib/useUkTime'
import card from '../styles/card.module.css'
import page from '../styles/page.module.css'
import s from './EnergyMixPage.module.css'

const RELATIVE_DAYS: RelativeDay[] = ['today', 'tomorrow', 'dayAfter']

/** Maps "2026-12-06" → "today" etc., based on the current UK date. */
function relativeDays(now: number): Map<string, RelativeDay> {
  const today = toUk(now)
  return new Map(RELATIVE_DAYS.map((label, offset) => [ukDateKey(addDays(today, offset)), label]))
}

/** Last interval end per UK day, i.e. how far the forecast reaches on that day. */
function forecastEnds(intervals: Interval[] | undefined): Map<string, string> {
  const ends = new Map<string, string>()
  for (const interval of intervals ?? []) {
    const key = ukDateKey(interval.from)
    const current = ends.get(key)
    if (!current || Date.parse(interval.to) > Date.parse(current)) ends.set(key, interval.to)
  }
  return ends
}

const cardsSkeleton = (
  <div className={s.dayCards}>
    {[0, 1, 2].map((i) => (
      <div key={i} className={card.card}>
        <Skeleton lines={3} />
      </div>
    ))}
  </div>
)

export function EnergyMixPage() {
  const { t } = useTranslation()
  const time = useUkTime()
  const now = useNow()
  const mixQuery = useEnergyMix()
  const intervalsQuery = useIntervals()

  const intervals = intervalsQuery.data?.intervals
  const ends = useMemo(() => forecastEnds(intervals), [intervals])
  const relative = useMemo(() => relativeDays(now), [now])

  return (
    <section className={page.page}>

      <PageHeader title={t('pages.energyMix.title')} description={t('pages.energyMix.description')} />

      <QueryState<EnergyMix> query={mixQuery} isEmpty={(data) => data.days.length === 0} skeleton={cardsSkeleton}>
        {(mix) => (
          <>
            <div className={s.dayCards}>

              {mix.days.map((day) => (
                <DayMixCard
                  key={day.date}
                  day={day}
                  relativeDay={relative.get(day.date)}
                  forecastEnd={ends.get(day.date)}
                />
              ))}

            </div>

            <FuelLegend />

            <FuelTable days={mix.days} />

            <p className={cx('muted', page.dataNote)}>
              {t('pages.energyMix.fetchedAt', { time: time.labelled(time.dateTime(mix.fetchedAt)) })}
              {mix.isStale && ` · ${t('pages.energyMix.stale')}`}
            </p>
          </>
        )}
      </QueryState>

      <QueryState query={intervalsQuery} skeleton={<Skeleton height="16rem" lines={1} />}>
        {(data) => <CleanShareChart intervals={data.intervals} now={now} />}
      </QueryState>

    </section>
  )
}
