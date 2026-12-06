import { TZDate } from '@date-fns/tz'
import { z } from 'zod'

import { MAX_HOURS, MIN_HOURS, type Interval } from '../api/types'
import { formatUkTime, UK_TIME_ZONE, ukDateKey } from './time'

/** Reservations start on the half-hour grid; UK offsets are whole hours, so UTC and UK alignment are equal. */
export const SLOT_MS = 30 * 60_000
const HOUR_MS = 60 * 60_000

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[03]0$/

/** Values of the booking form: a UK calendar day, a UK wall-clock start ("HH:mm") and whole hours. */
export interface BookingValues {
  date: string
  time: string
  hours: number
}

/** The instant of a UK wall-clock date and time ("2026-12-06", "14:30"). */
export function ukDateTimeToInstant(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(new TZDate(year, month - 1, day, hours, minutes, UK_TIME_ZONE).getTime())
}

/** The form values for an instant, in UK time. */
export function instantToBooking(instant: Date | string | number, hours: number): BookingValues {
  return { date: ukDateKey(instant), time: formatUkTime(instant, 'en'), hours }
}

/**
 * Start times of a UK day every 30 minutes ("00:00" … "23:30"). Built from instants, so a DST day
 * has 46 or 50 slots; the repeated hour of the autumn change is listed once.
 */
export function startTimeOptions(date: string): string[] {
  if (!DATE_PATTERN.test(date)) return []

  const [year, month, day] = date.split('-').map(Number)
  const from = new TZDate(year, month - 1, day, 0, 0, UK_TIME_ZONE).getTime()
  const to = new TZDate(year, month - 1, day + 1, 0, 0, UK_TIME_ZONE).getTime()

  const options = new Set<string>()
  for (let t = from; t < to; t += SLOT_MS) options.add(formatUkTime(t, 'en'))
  return [...options]
}

/** The first half-hour boundary at or after `now`. */
export function nextSlotStart(now: number): Date {
  return new Date(Math.ceil(now / SLOT_MS) * SLOT_MS)
}

export function reservationEnd(start: Date, hours: number): Date {
  return new Date(start.getTime() + hours * HOUR_MS)
}

/** Whole hours (1–6) closest to a selected range, e.g. from the calendar. */
export function hoursBetween(start: Date, end: Date): number {
  const hours = Math.round((end.getTime() - start.getTime()) / HOUR_MS)
  return Math.min(MAX_HOURS, Math.max(MIN_HOURS, hours))
}

/**
 * Average clean share of `[start, end)` from the 30-minute forecast intervals,
 * or `null` when the forecast does not cover the whole range.
 */
export function averageCleanShare(intervals: readonly Interval[], start: Date, end: Date): number | null {
  const from = start.getTime()
  const to = end.getTime()

  const covering = intervals.filter((i) => Date.parse(i.from) >= from && Date.parse(i.to) <= to)
  const expected = Math.round((to - from) / SLOT_MS)
  if (expected === 0 || covering.length < expected) return null

  return covering.reduce((sum, i) => sum + i.cleanShare, 0) / covering.length
}

/**
 * Validation of the booking form. Messages are i18n keys (translated where shown);
 * `now` is read on every validation, so "in the past" stays correct on a page left open.
 */
export function bookingSchema(now: () => number = Date.now) {
  return z
    .object({
      date: z.string().regex(DATE_PATTERN, 'pages.chargers.validation.date'),
      time: z.string().regex(TIME_PATTERN, 'pages.chargers.validation.time'),
      hours: z
        .number('pages.chargers.validation.hours')
        .int('pages.chargers.validation.hours')
        .min(MIN_HOURS, 'pages.chargers.validation.hours')
        .max(MAX_HOURS, 'pages.chargers.validation.hours'),
    })
    .superRefine((values, ctx) => {
      if (!DATE_PATTERN.test(values.date) || !TIME_PATTERN.test(values.time)) return

      if (ukDateTimeToInstant(values.date, values.time).getTime() < now()) {
        ctx.addIssue({ code: 'custom', path: ['time'], message: 'pages.chargers.validation.past' })
      }
    })
}

/** Initial form values from the "book this window" link (`?start=…&hours=…`), else the next free half hour. */
export function initialBooking(params: URLSearchParams, now: number, defaultHours = 1): BookingValues {
  const hoursParam = Number(params.get('hours'))
  const hours =
    Number.isInteger(hoursParam) && hoursParam >= MIN_HOURS && hoursParam <= MAX_HOURS ? hoursParam : defaultHours

  const start = Date.parse(params.get('start') ?? '')
  return instantToBooking(Number.isNaN(start) ? nextSlotStart(now) : start, hours)
}
