import type { Reservation } from '../api/types'

/** In-memory backend state used by the MSW handlers; reset before every test. */
export interface StoredReservation extends Reservation {
  clientId: string
}

export const db = {
  reservations: [] as StoredReservation[],
  /** Every request the handlers received, so tests can assert on query parameters. */
  requests: [] as URL[],
}

export function resetDb() {
  db.reservations = []
  db.requests = []
}

let sequence = 0

export function addReservation(init: {
  clientId: string
  chargerId: number
  start: string
  hours: number
  status?: string
  chargerName?: string
}): StoredReservation {
  const start = new Date(init.start)
  const reservation: StoredReservation = {
    id: `00000000-0000-4000-8000-${String(++sequence).padStart(12, '0')}`,
    clientId: init.clientId,
    chargerId: init.chargerId,
    chargerName: init.chargerName ?? `Charger ${init.chargerId}`,
    start: start.toISOString(),
    end: new Date(start.getTime() + init.hours * 3_600_000).toISOString(),
    durationHours: init.hours,
    status: init.status ?? 'Active',
    createdAt: new Date().toISOString(),
  }
  db.reservations.push(reservation)
  return reservation
}

/** Requests whose path is `pathname`. */
export function requestsTo(pathname: string): URL[] {
  return db.requests.filter((url) => url.pathname === pathname)
}
