import { useSyncExternalStore } from 'react'

import type { Reservation } from './types'

/**
 * The API only lists active reservations that have not ended (`/reservations/mine`), so past and cancelled ones
 * are remembered here, per browser. Every reservation the API returns is stored; cancelling marks it as cancelled.
 */
const STORAGE_KEY = 'gc-reservation-history'
/** Keeps the history small: the most recent entries by start. */
const MAX_ENTRIES = 200

export const CANCELLED_STATUS = 'Cancelled'

type History = Record<string, Reservation>

const listeners = new Set<() => void>()
let snapshot: History = read()

function read(): History {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as History) : {}
  } catch {
    return {}
  }
}

function write(next: History) {
  const kept = Object.values(next)
    .sort((a, b) => Date.parse(b.start) - Date.parse(a.start))
    .slice(0, MAX_ENTRIES)
  snapshot = Object.fromEntries(kept.map((r) => [r.id, r]))

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // Storage full or blocked: the history only lives for this session.
  }
  listeners.forEach((listener) => listener())
}

/** Stores (or refreshes) reservations returned by the API. */
export function rememberReservations(reservations: readonly Reservation[]) {
  if (reservations.length === 0) return
  write({ ...snapshot, ...Object.fromEntries(reservations.map((r) => [r.id, r])) })
}

export function markReservationCancelled(id: string) {
  const reservation = snapshot[id]
  if (!reservation) return
  write({ ...snapshot, [id]: { ...reservation, status: CANCELLED_STATUS } })
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  // Another tab changed the history.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    snapshot = read()
    listener()
  }
  window.addEventListener('storage', onStorage)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Every reservation this browser knows about, keyed by id. */
export function useReservationHistory(): History {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot)
}
