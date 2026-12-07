import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { MAX_HOURS, MIN_HOURS, useChargers, useChargingWindow, useIntervals, type Charger, type ChargingWindow } from '../api'
import { CleanShareChart } from '../components/energy/CleanShareChart'
import { LeafIcon, PlugIcon } from '../components/icons'
import { routes } from '../components/layout/navItems'
import { PageHeader } from '../components/PageHeader'
import { QueryState } from '../components/QueryState'
import { Skeleton } from '../components/Skeleton'
import { ToggleGroup, type ToggleOption } from '../components/ToggleGroup'
import { useNow } from '../hooks/useNow'
import { currentLanguage } from '../i18n'
import { formatPercent } from '../lib/format'
import { toUk, ukDateKey } from '../lib/time'
import { cx } from '../lib/cx'
import { useUkTime } from '../lib/useUkTime'
import card from '../styles/card.module.css'
import form from '../styles/form.module.css'
import page from '../styles/page.module.css'
import s from './ChargingWindowPage.module.css'

const DEFAULT_HOURS = 3
const HOUR_OPTIONS = Array.from({ length: MAX_HOURS - MIN_HOURS + 1 }, (_, i) => MIN_HOURS + i)

function parseHours(value: string | null): number {
  const hours = Number(value)
  return Number.isInteger(hours) && hours >= MIN_HOURS && hours <= MAX_HOURS ? hours : DEFAULT_HOURS
}

function parseChargerId(value: string | null): number | undefined {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

/** Link to the booking screen with the window (and the charger, if chosen) prefilled. */
function bookingHref(result: Pick<ChargingWindow, 'start' | 'hours'>, chargerId?: number): string {
  const params = new URLSearchParams({ start: result.start, hours: String(result.hours) })
  if (chargerId !== undefined) params.set('charger', String(chargerId))
  return `${routes.chargers}?${params}`
}

interface WindowResultProps {
  result: ChargingWindow
  updating: boolean
  /** The charger the window was checked against; `undefined` = any charger. */
  charger?: Charger
}

function WindowResult({ result, updating, charger }: WindowResultProps) {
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
    <article className={s.result} aria-labelledby="result-title" aria-busy={updating}>
      <header className={s.header}>
        <h2 id="result-title" className={s.eyebrow}>
          <LeafIcon width={16} height={16} />
          {t('pages.chargingWindow.resultTitle', { hours: result.hours })}
        </h2>
        {updating && <span className={cx('muted', s.updating)}>{t('pages.chargingWindow.updating')}</span>}
      </header>

      <p className={s.day}>
        {crossesMidnight
          ? `${time.calendarDate(startDay)} – ${time.calendarDate(endDay)}`
          : time.calendarDate(startDay)}
      </p>

      <p className={s.time}>
        <time dateTime={result.start}>{startLabel}</time>
        <span aria-hidden="true"> → </span>
        <span className="visually-hidden"> – </span>
        <time dateTime={result.end}>{endLabel}</time>
        <span className={cx('muted', s.zone)}> ({time.ukLabel})</span>
      </p>

      <p className={s.value}>
        <span className={s.percent}>{formatPercent(result.cleanShare, language)}</span>
        <span className="muted">{t('pages.chargingWindow.cleanEnergy')}</span>
      </p>

      {charger && (
        <p className={s.charger}>
          <PlugIcon width={16} height={16} aria-hidden="true" />
          {t('pages.chargingWindow.freeOn', { charger: charger.name })}
        </p>
      )}

      <Link to={bookingHref(result, charger?.id)} className={s.book}>
        {t('pages.chargingWindow.book')}
      </Link>

      <p className={cx('muted', s.note)}>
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
  const chargerId = parseChargerId(searchParams.get('charger'))

  const chargersQuery = useChargers()
  const windowQuery = useChargingWindow(hours, chargerId)
  const charger = chargersQuery.data?.find((c) => c.id === chargerId)
  const intervalsQuery = useIntervals()

  const options: ToggleOption<number>[] = HOUR_OPTIONS.map((h) => ({
    value: h,
    label: t('pages.chargingWindow.hoursShort', { count: h }),
    ariaLabel: t('pages.chargingWindow.hours', { count: h }),
  }))

  const setParam = (name: string, value: string | undefined) =>
    setSearchParams(
      (params) => {
        if (value === undefined) params.delete(name)
        else params.set(name, value)
        return params
      },
      { replace: true },
    )

  const selectHours = (value: number) => setParam('hours', String(value))
  const selectCharger = (value: string) => setParam('charger', value || undefined)

  const result = windowQuery.data

  return (
    <section className={page.page}>
      <PageHeader title={t('pages.chargingWindow.title')} description={t('pages.chargingWindow.description')} />

      <div className={s.controls}>
        <span className={s.controlsLabel} aria-hidden="true">
          {t('pages.chargingWindow.durationLabel')}
        </span>
        <ToggleGroup
          options={options}
          value={hours}
          onChange={selectHours}
          label={t('pages.chargingWindow.durationLabel')}
        />
      </div>

      <div className={s.chargerField}>
        <label htmlFor="window-charger">{t('pages.chargingWindow.chargerLabel')}</label>
        <select
          id="window-charger"
          className={form.input}
          value={chargerId ?? ''}
          onChange={(event) => selectCharger(event.target.value)}
          disabled={!chargersQuery.isSuccess}
          aria-describedby="window-charger-hint"
        >
          <option value="">{t('pages.chargingWindow.anyCharger')}</option>
          {chargersQuery.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.location}
            </option>
          ))}
        </select>
        <p id="window-charger-hint" className={cx('muted', form.hint)}>
          {t('pages.chargingWindow.chargerHint')}
        </p>
      </div>

      <QueryState<ChargingWindow> query={windowQuery} skeleton={<div className={card.card}><Skeleton lines={4} /></div>}>
        {(data) => <WindowResult result={data} updating={windowQuery.isPlaceholderData} charger={charger} />}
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
