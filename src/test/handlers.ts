import { http, HttpResponse } from 'msw'

import type { ChargerReservations, ChargingWindow, ConflictRange, CreateReservationRequest, Reservation } from '../api'
import { apiUrl } from './api'
import { db, type StoredReservation } from './db'
import { chargers, energyMix, FETCHED_AT, intervalsResponse } from './fixtures'

const HOUR_MS = 3_600_000

/** ProblemDetails as the API sends it (RFC 7807 + `code` + extensions). */
export function problem(status: number, code: string, title: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    { type: `https://httpstatuses.io/${status}`, title, status, code, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

/** The API never exposes the owner's client id. */
function toResponse(stored: StoredReservation): Reservation {
  const { id, chargerId, chargerName, start, end, durationHours, status, createdAt } = stored
  return { id, chargerId, chargerName, start, end, durationHours, status, createdAt }
}

const isActive = (r: StoredReservation) => r.status === 'Active'
const overlaps = (r: { start: string; end: string }, start: number, end: number) =>
  Date.parse(r.start) < end && start < Date.parse(r.end)

/** Earliest start ≥ `start` at which `hours` fit between the busy ranges of a charger. */
function nextFreeStart(busy: StoredReservation[], start: number, hours: number): number {
  let candidate = start
  for (;;) {
    const blocking = busy.filter((r) => overlaps(r, candidate, candidate + hours * HOUR_MS))
    if (blocking.length === 0) return candidate
    candidate = Math.max(...blocking.map((r) => Date.parse(r.end)))
  }
}

/** Default answer of /charging-window: tomorrow 02:00 UK time, later when a charger is given (its night is taken). */
export function chargingWindow(hours: number, start = '2026-12-06T02:00:00Z', cleanShare = 79.5): ChargingWindow {
  return {
    start: new Date(start).toISOString(),
    end: new Date(Date.parse(start) + hours * HOUR_MS).toISOString(),
    hours,
    cleanShare,
    fetchedAt: FETCHED_AT,
    isStale: false,
  }
}

/** One handler per API endpoint, backed by the in-memory {@link db}. */
export const handlers = [
  http.all(apiUrl('/api/*'), ({ request }) => {
    db.requests.push(new URL(request.url))
    // Fall through to the matching handler below.
  }),

  http.get(apiUrl('/api/energy-mix'), () => HttpResponse.json(energyMix)),

  http.get(apiUrl('/api/energy-mix/intervals'), () => HttpResponse.json(intervalsResponse)),

  http.get(apiUrl('/api/charging-window'), ({ request }) => {
    const query = new URL(request.url).searchParams
    const hours = Number(query.get('hours'))
    if (!Number.isInteger(hours) || hours < 1 || hours > 6) {
      return problem(400, 'INVALID_DURATION', 'Bad Request')
    }
    const chargerId = query.get('chargerId')
    if (chargerId === null) return HttpResponse.json(chargingWindow(hours))
    if (!chargers.some((c) => c.id === Number(chargerId))) return problem(404, 'CHARGER_NOT_FOUND', 'Not Found')
    return HttpResponse.json(chargingWindow(hours, '2026-12-06T13:00:00Z', 61.2))
  }),

  http.get(apiUrl('/api/chargers'), () => HttpResponse.json(chargers)),

  http.get(apiUrl('/api/chargers/:id'), ({ params }) => {
    const charger = chargers.find((c) => c.id === Number(params.id))
    return charger ? HttpResponse.json(charger) : problem(404, 'CHARGER_NOT_FOUND', 'Not Found')
  }),

  http.get(apiUrl('/api/chargers/:id/reservations'), ({ request, params }) => {
    const chargerId = Number(params.id)
    if (!chargers.some((c) => c.id === chargerId)) return problem(404, 'CHARGER_NOT_FOUND', 'Not Found')

    const clientId = request.headers.get('X-Client-Id')
    const query = new URL(request.url).searchParams
    const from = query.get('from') ?? '2026-12-05T00:00:00Z'
    const to = query.get('to') ?? new Date(Date.parse(from) + 3 * 24 * HOUR_MS).toISOString()

    const body: ChargerReservations = {
      chargerId,
      from,
      to,
      reservations: db.reservations
        .filter((r) => r.chargerId === chargerId && isActive(r) && overlaps(r, Date.parse(from), Date.parse(to)))
        .map((r) => ({ id: r.clientId === clientId ? r.id : null, start: r.start, end: r.end, isMine: r.clientId === clientId })),
    }
    return HttpResponse.json(body)
  }),

  http.post(apiUrl('/api/reservations'), async ({ request }) => {
    const clientId = request.headers.get('X-Client-Id')
    if (!clientId) return problem(400, 'MISSING_CLIENT_ID', 'Bad Request')

    const body = (await request.json()) as CreateReservationRequest
    const charger = chargers.find((c) => c.id === body.chargerId)
    if (!charger) return problem(404, 'CHARGER_NOT_FOUND', 'Not Found')

    const start = Date.parse(body.start)
    const end = start + body.durationHours * HOUR_MS
    const busy = db.reservations.filter((r) => r.chargerId === charger.id && isActive(r))
    const conflicts: ConflictRange[] = busy.filter((r) => overlaps(r, start, end)).map(({ start, end }) => ({ start, end }))

    if (conflicts.length > 0) {
      return problem(409, 'RESERVATION_CONFLICT', 'Conflict', {
        conflicts,
        nextFreeStart: new Date(nextFreeStart(busy, start, body.durationHours)).toISOString(),
      })
    }

    const reservation: StoredReservation = {
      id: crypto.randomUUID(),
      clientId,
      chargerId: charger.id,
      chargerName: charger.name,
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      durationHours: body.durationHours,
      status: 'Active',
      createdAt: new Date().toISOString(),
    }
    db.reservations.push(reservation)
    return HttpResponse.json(toResponse(reservation), { status: 201 })
  }),

  http.get(apiUrl('/api/reservations/mine'), ({ request }) => {
    const clientId = request.headers.get('X-Client-Id')
    const now = Date.now()
    return HttpResponse.json(
      db.reservations
        .filter((r) => r.clientId === clientId && isActive(r) && Date.parse(r.end) > now)
        .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
        .map(toResponse),
    )
  }),

  http.get(apiUrl('/api/reservations/mine/export.ics'), () =>
    new HttpResponse('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="greencharge-reservations.ics"',
      },
    }),
  ),

  http.get(apiUrl('/api/reservations/mine/export.csv'), () =>
    new HttpResponse('id,charger,start,end\r\n', {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="greencharge-reservations.csv"',
      },
    }),
  ),

  http.delete(apiUrl('/api/reservations/:id'), ({ request, params }) => {
    const clientId = request.headers.get('X-Client-Id')
    const reservation = db.reservations.find((r) => r.id === params.id && r.clientId === clientId)
    if (!reservation || !isActive(reservation)) return problem(404, 'RESERVATION_NOT_FOUND', 'Not Found')
    if (Date.parse(reservation.start) <= Date.now()) return problem(409, 'RESERVATION_ALREADY_STARTED', 'Conflict')

    reservation.status = 'Cancelled'
    return new HttpResponse(null, { status: 204 })
  }),
]
