import { tz, TZDate } from '@date-fns/tz'
import { addDays, format, isSameDay, type Locale } from 'date-fns'
import { enGB, pl } from 'date-fns/locale'

import type { Language } from '../i18n'

/**
 * All times are shown in UK time: the forecast is for Great Britain and the chargers are there,
 * so the times must not shift with the viewer's time zone. Always pair them with the "UK time" label.
 */
export const UK_TIME_ZONE = 'Europe/London'

const inUk = tz(UK_TIME_ZONE)

const LOCALES: Record<Language, Locale> = { pl, en: enGB }

type DateInput = Date | string | number

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value)
}

function formatUk(value: DateInput, pattern: string, language: Language): string {
  return format(toDate(value), pattern, { in: inUk, locale: LOCALES[language] })
}

/** The instant as a date-time in the UK zone (for date arithmetic in UK days). */
export function toUk(value: DateInput): TZDate {
  return new TZDate(toDate(value), UK_TIME_ZONE)
}

/** "14:30" */
export function formatUkTime(value: DateInput, language: Language): string {
  return formatUk(value, 'HH:mm', language)
}

/** "sobota, 6 grudnia" / "Saturday, 6 December" */
export function formatUkDate(value: DateInput, language: Language): string {
  return formatUk(value, 'EEEE, d MMMM', language)
}

/** "6 gru, 14:30" / "6 Dec, 14:30" */
export function formatUkDateTime(value: DateInput, language: Language): string {
  return formatUk(value, 'd MMM, HH:mm', language)
}

/**
 * A `[start, end)` range: "6 gru, 14:00–17:00" within one UK day (an end at midnight is shown as 24:00),
 * "6 gru, 22:00 – 7 gru, 02:00" across days.
 */
export function formatUkRange(start: DateInput, end: DateInput, language: Language): string {
  const from = toUk(start)
  const to = toUk(end)

  if (isSameDay(from, to, { in: inUk })) {
    return `${formatUkDateTime(from, language)}–${formatUkTime(to, language)}`
  }

  const endsAtMidnight = to.getHours() === 0 && to.getMinutes() === 0
  if (endsAtMidnight && isSameDay(addDays(from, 1, { in: inUk }), to, { in: inUk })) {
    return `${formatUkDateTime(from, language)}–24:00`
  }

  return `${formatUkDateTime(from, language)} – ${formatUkDateTime(to, language)}`
}

/**
 * A calendar day from the API (`DateOnly`, "2026-12-06"), e.g. "sobota, 6 grudnia".
 * Not an instant, so it must not be shifted by any time zone.
 */
export function formatCalendarDate(isoDate: string, language: Language, pattern = 'EEEE, d MMMM'): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return format(new TZDate(year, month - 1, day, 12, UK_TIME_ZONE), pattern, { in: inUk, locale: LOCALES[language] })
}

/** UK calendar day of an instant ("2026-12-06"), for grouping by day. */
export function ukDateKey(value: DateInput): string {
  return formatUk(value, 'yyyy-MM-dd', 'en')
}

/** Appends the zone label: "14:30 (czas UK)". */
export function withUkLabel(text: string, ukLabel: string): string {
  return `${text} (${ukLabel})`
}
