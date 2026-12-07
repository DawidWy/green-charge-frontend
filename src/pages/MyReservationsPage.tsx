import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import {
  CANCELLED_STATUS,
  downloadReservationsExport,
  useCancelReservation,
  useIntervals,
  useMyReservations,
  useReservationHistory,
  type ExportFormat,
  type Interval,
  type Reservation,
} from '../api'
import { Dialog } from '../components/Dialog'
import { CalendarIcon, LeafIcon, PlugIcon } from '../components/icons'
import { routes } from '../components/layout/navItems'
import { PageHeader } from '../components/PageHeader'
import { QueryState } from '../components/QueryState'
import { Skeleton } from '../components/Skeleton'
import { Tabs, type TabItem } from '../components/Tabs'
import { useNow } from '../hooks/useNow'
import { currentLanguage } from '../i18n'
import { errorMessage } from '../i18n/errorMessage'
import { averageCleanShare } from '../lib/booking'
import { formatPercent } from '../lib/format'
import { cx } from '../lib/cx'
import { useUkTime } from '../lib/useUkTime'
import badge from '../styles/badge.module.css'
import button from '../styles/button.module.css'
import page from '../styles/page.module.css'
import s from './MyReservationsPage.module.css'

const TABS = ['upcoming', 'past', 'cancelled'] as const
type Tab = (typeof TABS)[number]

function parseTab(value: string | null): Tab {
  return TABS.includes(value as Tab) ? (value as Tab) : 'upcoming'
}

/**
 * Upcoming = what the API lists now (active, not ended). Past and cancelled come from this browser's history,
 * since the API does not return them.
 */
function groupReservations(upcoming: readonly Reservation[], history: Record<string, Reservation>, now: number) {
  const active = new Set(upcoming.map((r) => r.id))
  const past: Reservation[] = []
  const cancelled: Reservation[] = []

  for (const reservation of Object.values(history)) {
    if (active.has(reservation.id)) continue

    if (reservation.status === CANCELLED_STATUS) cancelled.push(reservation)
    else if (Date.parse(reservation.end) <= now) past.push(reservation)
    // Active and not ended, but missing from the API list: it was cancelled elsewhere.
    else cancelled.push({ ...reservation, status: CANCELLED_STATUS })
  }

  const byStartDesc = (a: Reservation, b: Reservation) => Date.parse(b.start) - Date.parse(a.start)
  return { upcoming: [...upcoming], past: past.sort(byStartDesc), cancelled: cancelled.sort(byStartDesc) }
}

export function MyReservationsPage() {
  const { t } = useTranslation()
  const now = useNow()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))

  const mine = useMyReservations()
  const history = useReservationHistory()
  const cancel = useCancelReservation()
  const intervals = useIntervals().data?.intervals
  const [toCancel, setToCancel] = useState<Reservation | null>(null)
  const [downloading, setDownloading] = useState<ExportFormat | null>(null)

  const groups = useMemo(() => groupReservations(mine.data ?? [], history, now), [mine.data, history, now])

  const tabs: TabItem<Tab>[] = TABS.map((value) => ({
    value,
    label: (
      <>
        {t(`pages.reservations.tabs.${value}`)}
        {mine.isSuccess && <span className={s.tabCount}>{groups[value].length}</span>}
      </>
    ),
  }))

  const selectTab = (value: Tab) =>
    setSearchParams(
      (params) => {
        params.set('tab', value)
        return params
      },
      { replace: true },
    )

  const confirmCancel = () => {
    if (!toCancel) return
    const reservation = toCancel
    setToCancel(null)

    cancel.mutate(reservation.id, {
      onSuccess: () => toast.success(t('pages.reservations.cancelled', { charger: chargerName(reservation) })),
      onError: (error) => toast.error(errorMessage(error, t)),
    })
  }

  const download = async (format: ExportFormat) => {
    setDownloading(format)
    try {
      await downloadReservationsExport(format)
    } catch (error) {
      toast.error(errorMessage(error, t))
    } finally {
      setDownloading(null)
    }
  }

  const chargerName = (r: Reservation) => r.chargerName ?? t('pages.reservations.charger', { id: r.chargerId })

  return (
    <section className={page.page}>
      <PageHeader title={t('pages.reservations.title')} description={t('pages.reservations.description')} />

      <div className={s.exportActions} role="group" aria-label={t('pages.reservations.export')}>
        <button type="button" className={button.secondary} onClick={() => void download('ics')} disabled={downloading !== null}>
          <CalendarIcon width={16} height={16} />
          {downloading === 'ics' ? t('pages.reservations.downloading') : t('pages.reservations.downloadIcs')}
        </button>
        <button type="button" className={button.secondary} onClick={() => void download('csv')} disabled={downloading !== null}>
          {downloading === 'csv' ? t('pages.reservations.downloading') : t('pages.reservations.downloadCsv')}
        </button>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={selectTab} label={t('pages.reservations.tabsLabel')}>
        <QueryState
          query={mine}
          skeleton={<Skeleton lines={3} height="4.5rem" />}
          isEmpty={() => groups[tab].length === 0}
          empty={
            <div className={s.emptyState}>
              <p className="muted">{t(`pages.reservations.empty.${tab}`)}</p>
              {tab === 'upcoming' && (
                <Link to={routes.chargers} className={button.primary}>
                  {t('pages.reservations.bookNow')}
                </Link>
              )}
            </div>
          }
        >
          {() => (
            <ul className={s.list}>
              {groups[tab].map((reservation) => (
                <ReservationItem
                  key={reservation.id}
                  reservation={reservation}
                  chargerName={chargerName(reservation)}
                  intervals={intervals}
                  now={now}
                  tab={tab}
                  onCancel={() => setToCancel(reservation)}
                  cancelling={cancel.isPending && cancel.variables === reservation.id}
                />
              ))}
            </ul>
          )}
        </QueryState>
      </Tabs>

      <p className={cx('muted', page.dataNote)}>{t('pages.reservations.historyNote')}</p>

      <Dialog
        open={toCancel !== null}
        onClose={() => setToCancel(null)}
        title={t('pages.reservations.cancelTitle')}
        description={toCancel && <CancelSummary reservation={toCancel} chargerName={chargerName(toCancel)} />}
        actions={
          <>
            <button type="button" className={button.secondary} onClick={() => setToCancel(null)} autoFocus>
              {t('pages.reservations.keep')}
            </button>
            <button type="button" className={button.danger} onClick={confirmCancel}>
              {t('pages.reservations.confirmCancel')}
            </button>
          </>
        }
      />
    </section>
  )
}

function CancelSummary({ reservation, chargerName }: { reservation: Reservation; chargerName: string }) {
  const { t } = useTranslation()
  const time = useUkTime()

  return (
    <p>
      {t('pages.reservations.cancelQuestion', {
        charger: chargerName,
        range: time.labelled(time.range(reservation.start, reservation.end)),
      })}
    </p>
  )
}

/** Green score thresholds (average clean share in %). */
const GREEN_SCORE_HIGH = 60
const GREEN_SCORE_MEDIUM = 40

type GreenLevel = 'high' | 'medium' | 'low'

function greenLevel(cleanShare: number): GreenLevel {
  if (cleanShare >= GREEN_SCORE_HIGH) return 'high'
  if (cleanShare >= GREEN_SCORE_MEDIUM) return 'medium'
  return 'low'
}

/** Average clean energy share of the reservation's time, from the forecast; hidden while it loads. */
function GreenScore({ reservation, intervals }: { reservation: Reservation; intervals?: readonly Interval[] }) {
  const { t } = useTranslation()
  if (!intervals) return null

  const share = averageCleanShare(intervals, new Date(reservation.start), new Date(reservation.end))
  if (share === null) {
    return <p className={cx(s.greenScore, s.none)}>{t('pages.reservations.greenScoreUnknown')}</p>
  }

  const level = greenLevel(share)
  return (
    <p className={cx(s.greenScore, s[level])}>
      <LeafIcon width={14} height={14} aria-hidden="true" />
      <span>
        {t('pages.reservations.greenScore')}: <strong>{formatPercent(share, currentLanguage())}</strong>
        <span className={s.level}> · {t(`pages.reservations.greenLevels.${level}`)}</span>
      </span>
    </p>
  )
}

interface ReservationItemProps {
  reservation: Reservation
  chargerName: string
  intervals?: readonly Interval[]
  now: number
  tab: Tab
  onCancel: () => void
  cancelling: boolean
}

function ReservationItem({ reservation, chargerName, intervals, now, tab, onCancel, cancelling }: ReservationItemProps) {
  const { t } = useTranslation()
  const time = useUkTime()
  const started = Date.parse(reservation.start) <= now

  return (
    <li className={s.reservation}>
      <span className={s.icon} aria-hidden="true">
        <PlugIcon />
      </span>
      <div className={s.body}>
        <p className={s.charger}>{chargerName}</p>
        <p>
          <time dateTime={reservation.start}>{time.range(reservation.start, reservation.end)}</time>
          <span className="muted"> ({time.ukLabel})</span>
        </p>
        <p className="muted">{t('pages.chargingWindow.hours', { count: reservation.durationHours })}</p>
        <GreenScore reservation={reservation} intervals={intervals} />
      </div>
      <div className={s.side}>
        {tab === 'upcoming' && started && <span className={badge.accent}>{t('pages.reservations.inProgress')}</span>}
        {tab === 'cancelled' && <span className={badge.info}>{t('pages.reservations.statusCancelled')}</span>}
        {tab === 'upcoming' && !started && (
          <button type="button" className={button.secondary} onClick={onCancel} disabled={cancelling}>
            {t('pages.reservations.cancel')}
          </button>
        )}
      </div>
    </li>
  )
}
