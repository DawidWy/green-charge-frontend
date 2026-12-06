/** Query keys in one place, so mutations can invalidate exactly what they affect. */
export const queryKeys = {
  energyMix: ['energy-mix'] as const,
  intervals: ['energy-mix', 'intervals'] as const,
  chargingWindowAll: ['charging-window'] as const,
  chargingWindow: (hours: number, chargerId?: number) => ['charging-window', hours, chargerId ?? null] as const,
  chargers: ['chargers'] as const,
  chargerReservationsAll: ['chargers', 'reservations'] as const,
  chargerReservations: (chargerId: number, from?: string, to?: string) =>
    ['chargers', 'reservations', chargerId, { from, to }] as const,
  myReservations: ['reservations', 'mine'] as const,
}
