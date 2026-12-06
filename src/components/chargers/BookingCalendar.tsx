import type { DateSelectArg, DatesSetArg, EventInput } from '@fullcalendar/core'
import enGbLocale from '@fullcalendar/core/locales/en-gb'
import plLocale from '@fullcalendar/core/locales/pl'
import interactionPlugin from '@fullcalendar/interaction'
import luxonPlugin from '@fullcalendar/luxon3'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { MAX_HOURS, useChargerReservations, type ReservationRange } from '../../api'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { currentLanguage } from '../../i18n'
import { errorMessage } from '../../i18n/errorMessage'
import { UK_TIME_ZONE } from '../../lib/time'

const PLUGINS = [timeGridPlugin, interactionPlugin, luxonPlugin]
const TIME_FORMAT = { hour: '2-digit', minute: '2-digit', hour12: false } as const
const MAX_SELECTION_MS = MAX_HOURS * 60 * 60_000

type SlotKind = 'busy' | 'mine' | 'draft'

interface BookingCalendarProps {
  chargerId: number
  /** The range currently in the form, drawn as a draft event. */
  selection: { start: Date; end: Date } | null
  onSelect: (start: Date, end: Date) => void
  now: number
}

/**
 * Week (day on phones) of a charger in UK time: occupied slots, the user's own ones in another colour,
 * and the draft from the form. Selecting free slots fills the form.
 */
export function BookingCalendar({ chargerId, selection, onSelect, now }: BookingCalendarProps) {
  const { t } = useTranslation()
  const calendarRef = useRef<FullCalendar>(null)
  const narrow = useMediaQuery('(max-width: 639px)')
  const view = narrow ? 'timeGridDay' : 'timeGridWeek'

  // Visible range, reported by FullCalendar; the query waits for it.
  const [range, setRange] = useState<ReservationRange>()
  const reservations = useChargerReservations(range ? chargerId : undefined, range)

  useEffect(() => {
    calendarRef.current?.getApi().changeView(view)
  }, [view])

  const selectionStart = selection?.start.getTime()
  useEffect(() => {
    if (selectionStart !== undefined) calendarRef.current?.getApi().gotoDate(selectionStart)
  }, [selectionStart])

  const events = useMemo<EventInput[]>(() => {
    const slots: EventInput[] = (reservations.data?.reservations ?? []).map((r) => ({
      id: r.id ?? `${r.start}-${r.end}`,
      start: r.start,
      end: r.end,
      title: r.isMine ? t('pages.chargers.calendar.mine') : t('pages.chargers.calendar.busy'),
      classNames: [r.isMine ? 'slot slot--mine' : 'slot slot--busy'],
      extendedProps: { kind: (r.isMine ? 'mine' : 'busy') satisfies SlotKind },
    }))

    if (selection) {
      slots.push({
        id: 'draft',
        start: selection.start,
        end: selection.end,
        title: t('pages.chargers.calendar.draft'),
        classNames: ['slot slot--draft'],
        extendedProps: { kind: 'draft' satisfies SlotKind },
      })
    }

    return slots
  }, [reservations.data, selection, t])

  const onDatesSet = (info: DatesSetArg) => {
    const from = info.start.toISOString()
    const to = info.end.toISOString()
    setRange((current) => (current?.from === from && current.to === to ? current : { from, to }))
  }

  const onSelectRange = (info: DateSelectArg) => {
    onSelect(info.start, info.end)
    // The draft event shows the choice from now on.
    info.view.calendar.unselect()
  }

  return (
    <section className="card calendar" aria-labelledby="calendar-title">
      <header className="calendar__header">
        <h3 id="calendar-title" className="section-title">
          {t('pages.chargers.calendar.title')}
        </h3>
        <p className="muted calendar__hint">{t('pages.chargers.calendar.hint')}</p>
      </header>

      {reservations.isError && (
        <div className="inline-alert" role="alert">
          <span>{errorMessage(reservations.error, t)}</span>
          <button type="button" className="button button--secondary" onClick={() => void reservations.refetch()}>
            {t('queryState.retry')}
          </button>
        </div>
      )}

      <div className="calendar__frame" aria-busy={reservations.isFetching}>
        <FullCalendar
          ref={calendarRef}
          plugins={PLUGINS}
          timeZone={UK_TIME_ZONE}
          locale={currentLanguage() === 'pl' ? plLocale : enGbLocale}
          initialView={view}
          initialDate={selection?.start}
          firstDay={1}
          headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
          height={narrow ? 560 : 640}
          allDaySlot={false}
          slotDuration="00:30:00"
          slotLabelInterval="01:00"
          slotLabelFormat={TIME_FORMAT}
          eventTimeFormat={TIME_FORMAT}
          scrollTime={selection ? scrollTimeFor(selection.start) : '07:00:00'}
          nowIndicator
          now={now}
          selectable
          selectMirror
          selectLongPressDelay={250}
          selectAllow={(info) =>
            info.start.getTime() >= now && info.end.getTime() - info.start.getTime() <= MAX_SELECTION_MS
          }
          selectOverlap={(event) => event.extendedProps.kind === 'draft'}
          select={onSelectRange}
          events={events}
          datesSet={onDatesSet}
        />
      </div>

      <ul className="calendar__legend" aria-label={t('pages.chargers.calendar.legend')}>
        <li>
          <span className="calendar__swatch slot--busy" aria-hidden="true" />
          {t('pages.chargers.calendar.busy')}
        </li>
        <li>
          <span className="calendar__swatch slot--mine" aria-hidden="true" />
          {t('pages.chargers.calendar.mine')}
        </li>
        <li>
          <span className="calendar__swatch slot--draft" aria-hidden="true" />
          {t('pages.chargers.calendar.draft')}
        </li>
      </ul>
    </section>
  )
}

/** Scrolls so the selection is visible with an hour of context above it (UK time). */
function scrollTimeFor(start: Date): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: UK_TIME_ZONE }).format(start))
  return `${String(Math.max(0, hour - 1)).padStart(2, '0')}:00:00`
}
