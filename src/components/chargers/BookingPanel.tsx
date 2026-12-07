import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import {
  ErrorCodes,
  MAX_HOURS,
  MIN_HOURS,
  useCreateReservation,
  useIntervals,
  type ApiError,
  type Charger,
} from '../../api'
import { useNow } from '../../hooks/useNow'
import { currentLanguage } from '../../i18n'
import { errorMessage } from '../../i18n/errorMessage'
import {
  averageCleanShare,
  bookingSchema,
  hoursBetween,
  instantToBooking,
  reservationEnd,
  startTimeOptions,
  ukDateTimeToInstant,
  type BookingValues,
} from '../../lib/booking'
import { cx } from '../../lib/cx'
import { formatPercent } from '../../lib/format'
import { ukDateKey } from '../../lib/time'
import { useUkTime } from '../../lib/useUkTime'
import alert from '../../styles/alert.module.css'
import button from '../../styles/button.module.css'
import form from '../../styles/form.module.css'
import page from '../../styles/page.module.css'
import { AlertIcon, LeafIcon } from '../icons'
import { ToggleGroup, type ToggleOption } from '../ToggleGroup'
import { BookingCalendar } from './BookingCalendar'
import s from './BookingPanel.module.css'

const HOUR_OPTIONS = Array.from({ length: MAX_HOURS - MIN_HOURS + 1 }, (_, i) => MIN_HOURS + i)

interface BookingPanelProps {
  charger: Charger
  /** Prefilled values (e.g. from the charging-window link). Kept when another charger is picked. */
  initial: BookingValues
}

export function BookingPanel({ charger, initial }: BookingPanelProps) {
  const { t } = useTranslation()
  const time = useUkTime()
  const language = currentLanguage()
  const now = useNow(30_000)

  const schema = useMemo(() => bookingSchema(), [])
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BookingValues>({ resolver: zodResolver(schema), defaultValues: initial, mode: 'onChange' })

  const [date, startTime, hours] = useWatch({ control, name: ['date', 'time', 'hours'] })
  const start = schema.safeParse({ date, time: startTime, hours }).success ? ukDateTimeToInstant(date, startTime) : null
  const end = start ? reservationEnd(start, hours) : null

  const intervals = useIntervals()
  const cleanShare = start && end && intervals.data ? averageCleanShare(intervals.data.intervals, start, end) : null

  const mutation = useCreateReservation()
  // An error of a request for another charger no longer applies.
  const error = mutation.variables?.chargerId === charger.id ? mutation.error : null

  const fill = (values: BookingValues) => {
    setValue('date', values.date, { shouldValidate: true })
    setValue('time', values.time, { shouldValidate: true })
    setValue('hours', values.hours, { shouldValidate: true })
  }

  const book = (startAt: Date, durationHours: number) =>
    mutation.mutate(
      { chargerId: charger.id, start: startAt.toISOString(), durationHours },
      {
        onSuccess: (reservation) =>
          toast.success(t('pages.chargers.booked', { charger: reservation.chargerName ?? charger.name }), {
            description: time.labelled(time.range(reservation.start, reservation.end)),
          }),
      },
    )

  const onSubmit = handleSubmit((values) => book(ukDateTimeToInstant(values.date, values.time), values.hours))

  const onCalendarSelect = (selectedStart: Date, selectedEnd: Date) => {
    mutation.reset()
    fill(instantToBooking(selectedStart, hoursBetween(selectedStart, selectedEnd)))
  }

  const bookFrom = (nextStart: string) => {
    fill(instantToBooking(nextStart, hours))
    book(new Date(nextStart), hours)
  }

  // Keep an unaligned value from the URL selectable, so its validation message makes sense.
  const timeOptions = startTimeOptions(date)
  if (startTime && !timeOptions.includes(startTime)) timeOptions.unshift(startTime)

  const hourOptions: ToggleOption<number>[] = HOUR_OPTIONS.map((h) => ({
    value: h,
    label: t('pages.chargingWindow.hoursShort', { count: h }),
    ariaLabel: t('pages.chargingWindow.hours', { count: h }),
  }))

  const fieldError = (message?: string) =>
    message ? (
      <p className={form.error} role="alert">
        {t(message as 'pages.chargers.validation.past')}
      </p>
    ) : null

  return (
    <section className={s.booking} aria-labelledby="booking-title" id="booking">
      <form className={s.form} onSubmit={onSubmit} noValidate>
        <h2 id="booking-title" className={page.sectionTitle}>
          {t('pages.chargers.bookTitle', { charger: charger.name })}
        </h2>
        <p className={cx('muted', s.zone)}>{t('pages.chargers.timesInUk', { ukLabel: time.ukLabel })}</p>

        <div className={form.field}>
          <label htmlFor="booking-date">{t('pages.chargers.date')}</label>
          <input
            id="booking-date"
            type="date"
            className={form.input}
            min={ukDateKey(now)}
            aria-invalid={!!errors.date}
            {...register('date')}
          />
          {fieldError(errors.date?.message)}
        </div>

        <div className={form.field}>
          <label htmlFor="booking-time">{t('pages.chargers.startTime')}</label>
          <select id="booking-time" className={form.input} aria-invalid={!!errors.time} {...register('time')}>
            {timeOptions.map((option) => (
              <option key={option} value={option} disabled={ukDateTimeToInstant(date, option).getTime() < now}>
                {option}
              </option>
            ))}
          </select>
          {fieldError(errors.time?.message)}
        </div>

        <div className={form.field}>
          <span className={form.label} id="booking-hours">
            {t('pages.chargingWindow.durationLabel')}
          </span>
          <Controller
            control={control}
            name="hours"
            render={({ field }) => (
              <ToggleGroup
                options={hourOptions}
                value={field.value}
                onChange={field.onChange}
                label={t('pages.chargingWindow.durationLabel')}
              />
            )}
          />
          {fieldError(errors.hours?.message)}
        </div>

        <dl className={s.preview} aria-live="polite">
          <div>
            <dt className="muted">{t('pages.chargers.end')}</dt>
            <dd>{end ? time.labelled(time.dateTime(end)) : '—'}</dd>
          </div>
          <div>
            <dt className="muted">{t('pages.chargers.cleanShare')}</dt>
            <dd>
              {cleanShare !== null ? (
                <span className={s.share}>
                  <LeafIcon width={16} height={16} />
                  {formatPercent(cleanShare, language)}
                </span>
              ) : intervals.isPending && start ? (
                t('queryState.loading')
              ) : (
                <span className="muted">{t('pages.chargers.noForecast')}</span>
              )}
            </dd>
          </div>
        </dl>

        {error && <BookingError error={error} requestedStart={mutation.variables?.start} onBookFrom={bookFrom} busy={mutation.isPending} />}

        <button type="submit" className={s.submit} disabled={mutation.isPending}>
          {mutation.isPending ? t('pages.chargers.booking') : t('pages.chargers.book')}
        </button>
      </form>

      <BookingCalendar
        chargerId={charger.id}
        selection={start && end ? { start, end } : null}
        onSelect={onCalendarSelect}
        now={now}
        className={s.calendar}
      />
    </section>
  )
}

interface BookingErrorProps {
  error: ApiError
  requestedStart?: string
  onBookFrom: (start: string) => void
  busy: boolean
}

/** 409: the colliding time and a one-click booking at the next free start; 400: every broken rule; else the mapped message. */
function BookingError({ error, requestedStart, onBookFrom, busy }: BookingErrorProps) {
  const { t } = useTranslation()
  const time = useUkTime()

  // Times only when on the requested day, otherwise with the date.
  const requestedDay = requestedStart ? ukDateKey(requestedStart) : undefined
  const label = (instant: string) => (ukDateKey(instant) === requestedDay ? time.time(instant) : time.dateTime(instant))

  if (error.code === ErrorCodes.ReservationConflict) {
    const ranges = error.conflicts.map((c) => `${label(c.start)}–${label(c.end)}`).join(', ')
    const next = error.nextFreeStart

    return (
      <div className={alert.alert} role="alert">
        <AlertIcon className={alert.icon} />
        <p>{ranges ? t('pages.chargers.conflict', { ranges }) : t('errors.RESERVATION_CONFLICT')}</p>
        {next && (
          <button type="button" className={button.secondary} onClick={() => onBookFrom(next)} disabled={busy}>
            {t('pages.chargers.bookFrom', { time: label(next) })}
          </button>
        )}
      </div>
    )
  }

  const rules = error.errors

  return (
    <div className={alert.alert} role="alert">
      <AlertIcon className={alert.icon} />
      {rules.length > 0 ? (
        <ul>
          {rules.map((rule) => (
            <li key={rule.code}>{t(`errors.${rule.code}` as 'errors.UNKNOWN_ERROR', { defaultValue: rule.message })}</li>
          ))}
        </ul>
      ) : (
        <p>{errorMessage(error, t)}</p>
      )}
    </div>
  )
}
