import { useQuery } from '@tanstack/react-query'

import { api, unwrap } from '../client'
import { getClientId } from '../clientId'
import { queryKeys } from '../queryKeys'

export function useChargers() {
  return useQuery({
    queryKey: queryKeys.chargers,
    queryFn: ({ signal }) => unwrap(api.GET('/api/chargers', { signal })),
    staleTime: 60 * 60_000,
  })
}

export interface ReservationRange {
  /** ISO 8601 with offset; default: today 00:00 UK time. */
  from?: string
  /** ISO 8601 with offset, exclusive; default: `from` + 3 days. */
  to?: string
}

/** Occupied slots of a charger; `isMine` marks this browser's reservations. */
export function useChargerReservations(chargerId: number | undefined, range: ReservationRange = {}) {
  const { from, to } = range

  return useQuery({
    queryKey: queryKeys.chargerReservations(chargerId ?? -1, from, to),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/chargers/{id}/reservations', {
          params: {
            path: { id: chargerId! },
            query: { from, to },
            header: { 'X-Client-Id': getClientId() },
          },
          signal,
        }),
      ),
    enabled: chargerId !== undefined,
    refetchInterval: 60_000,
  })
}
