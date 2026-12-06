import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { MAX_HOURS, MIN_HOURS, useChargingWindow, useIntervals, type ChargingWindow } from '../api'
import { CleanShareChart } from '../components/energy/CleanShareChart'
import { LeafIcon } from '../components/icons'
import { routes } from '../components/layout/navItems'
import { PageHeader } from '../components/PageHeader'
import { QueryState } from '../components/QueryState'
import { Skeleton } from '../components/Skeleton'
import { ToggleGroup, type ToggleOption } from '../components/ToggleGroup'
import { useNow } from '../hooks/useNow'
import { currentLanguage } from '../i18n'
import { formatPercent } from '../lib/format'
import { toUk, ukDateKey } from '../lib/time'
import { useUkTime } from '../lib/useUkTime'

const DEFAULT_HOURS = 3
const HOUR_OPTIONS = Array.from({ length: MAX_HOURS - MIN_HOURS + 1 }, (_, i) => MIN_HOURS + i)

function parseHours(value: string | null): number {
  const hours = Number(value)
  return Number.isInteger(hours) && hours >= MIN_HOURS && hours <= MAX_HOURS ? hours : DEFAULT_HOURS
}

/** Link to the booking screen with the window prefilled. */
function bookingHref(result: Pick<ChargingWindow, 'start' | 'hours'>): string {
  const params = new URLSearchParams({ start: result.start, hours: String(result.hours) })
  return `${routes.chargers}?${params}`
}

function WindowResult({ result, updating }: { result: ChargingWindow; updating: boolean }) {
  const { t } = useTranslation()
  const time = useUkTime()
  const language = currentLanguage()

  const startDay = ukDateKey(result.start)
  // The end is exclusive: a result ending at 00:00 still belongs to the start day.
  const endDay = ukDateKey(Date.parse(result.end) - 1)
  const crossesMidnight = startDay !== endDay
  const endsAtMidnight = !crossesMidnight && toUk(result.end).getHours() === 0 && toUk(result.end).getMinutes() === 0

  const startLabel = crossesMidnight ? time.dateTime(result.start) : time.time(result.start)
  const endLabel = crossesMidnight ? time.dateTime(result.end) : endsAtMidnight ? '24:00' : time.time(result.end)

  return (
    <article className="card result-card" aria-labelledby="result-title" aria-busy={updating}>
      <header className="result-card__header">
        <h2 id="result-title" className="result-card__eyebrow">
          <LeafIcon width={16} height={16} />
          {t('pages.chargingWindow.resultTitle', { hours: result.hours })}
        </h2>
        {updating && <span className="muted result-card__updating">{t('pages.chargingWindow.updating')}</span>}
      </header>

      <p className="result-card__day">
        {crossesMidnight
          ? `${time.calendarDate(startDay)} – ${time.calendarDate(endDay)}`
          : time.calendarDate(startDay)}
      </p>

      <p className="result-card__time">
        <time dateTime={result.start}>{startLabel}</time>
        <span aria-hidden="true"> → </span>
        <span className="visually-hidden"> – </span>
        <time dateTime={result.end}>{endLabel}</time>
        <span className="muted result-card__zone"> ({time.ukLabel})</span>
      </p>

      <p className="day-card__value">
        <span className="day-card__percent result-card__percent">{formatPercent(result.cleanShare, language)}</span>
        <span className="muted">{t('pages.chargingWindow.cleanEnergy')}</span>
      </p>

      <Link to={bookingHref(result)} className="button result-card__book">
        {t('pages.chargingWindow.book')}
      </Link>

      <p className="muted data-note result-card__note">
        {t('pages.energyMix.fetchedAt', { time: time.labelled(time.dateTime(result.fetchedAt)) })}
        {result.isStale && ` · ${t('pages.energyMix.stale')}`}
      </p>
    </article>
  )
}

export function ChargingWindowPage() {
  const { t } = useTranslation()
  const time = useUkTime()
  const now = useNow()
  const [searchParams, setSearchParams] = useSearchParams()
  const hours = parseHours(searchParams.get('hours'))

  const windowQuery = useChargingWindow(hours)
  const intervalsQuery = useIntervals()

  const options: ToggleOption<number>[] = HOUR_OPTIONS.map((h) => ({
    value: h,
    label: t('pages.chargingWindow.hoursShort', { count: h }),
    ariaLabel: t('pages.chargingWindow.hours', { count: h }),
  }))

  const selectHours = (value: number) =>
    setSearchParams(
      (params) => {
        params.set('hours', String(value))
        return params
      },
      { replace: true },
    )

  const result = windowQuery.data

  return (
    <section className="page">
      <PageHeader title={t('pages.chargingWindow.title')} description={t('pages.chargingWindow.description')} />

      <div className="window-controls">
        <span className="window-controls__label" aria-hidden="true">
          {t('pages.chargingWindow.durationLabel')}
        </span>
        <ToggleGroup
          options={options}
          value={hours}
          onChange={selectHours}
          label={t('pages.chargingWindow.durationLabel')}
        />
      </div>

      <QueryState<ChargingWindow> query={windowQuery} skeleton={<div className="card"><Skeleton lines={4} /></div>}>
        {(data) => <WindowResult result={data} updating={windowQuery.isPlaceholderData} />}
      </QueryState>

      <QueryState query={intervalsQuery} skeleton={<Skeleton height="16rem" lines={1} />}>
        {(data) => (
          <CleanShareChart
            intervals={data.intervals}
            now={now}
            title={t('pages.chargingWindow.chartTitle')}
            description={t('pages.chargingWindow.chartDescription', { ukLabel: time.ukLabel })}
            highlight={
              result && !windowQuery.isError
                ? { from: Date.parse(result.start), to: Date.parse(result.end), label: t('pages.chargingWindow.window') }
                : undefined
            }
          />
        )}
      </QueryState>
    </section>
  )
}
