import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'

import { api, unwrap } from '../client'
import { getClientId } from '../clientId'
import type { ApiError } from '../errors'
import { queryKeys } from '../queryKeys'
import { markReservationCancelled, rememberReservations } from '../reservationHistory'
import type { CreateReservationRequest, Reservation } from '../types'

const clientHeader = () => ({ 'X-Client-Id': getClientId() })

/** Everything that depends on reservations: "mine", charger calendars and per-charger charging windows. */
function invalidateAfterReservationChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.myReservations }),
    queryClient.invalidateQueries({ queryKey: queryKeys.chargerReservationsAll }),
    queryClient.invalidateQueries({ queryKey: queryKeys.chargingWindowAll }),
  ])
}

export function useMyReservations() {
  return useQuery({
    queryKey: queryKeys.myReservations,
    queryFn: async ({ signal }) => {
      const mine = await unwrap(api.GET('/api/reservations/mine', { params: { header: clientHeader() }, signal }))
      rememberReservations(mine)
      return mine
    },
  })
}

export function useCreateReservation() {
  const queryClient = useQueryClient()

  return useMutation<Reservation, ApiError, CreateReservationRequest>({
    mutationFn: (body) =>
      unwrap(api.POST('/api/reservations', { params: { header: clientHeader() }, body })),
    onSuccess: (reservation) => rememberReservations([reservation]),
    // On 409 the slot list is outdated too, so refresh on error as well.
    onSettled: () => invalidateAfterReservationChange(queryClient),
  })
}

export function useCancelReservation() {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, string, { previous?: Reservation[] }>({
    mutationFn: (id) =>
      unwrap(api.DELETE('/api/reservations/{id}', { params: { path: { id }, header: clientHeader() } })),
    onMutate: async (id) => {
      // Optimistically drop the reservation from "mine"; restored on error.
      await queryClient.cancelQueries({ queryKey: queryKeys.myReservations })
      const previous = queryClient.getQueryData<Reservation[]>(queryKeys.myReservations)
      queryClient.setQueryData<Reservation[]>(queryKeys.myReservations, (list) => list?.filter((r) => r.id !== id))
      return { previous }
    },
    onSuccess: (_data, id) => markReservationCancelled(id),
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.myReservations, context.previous)
    },
    onSettled: () => invalidateAfterReservationChange(queryClient),
  })
}

export type ExportFormat = 'ics' | 'csv'

const EXPORT_PATHS = {
  ics: '/api/reservations/mine/export.ics',
  csv: '/api/reservations/mine/export.csv',
} as const

/**
 * Downloads the export file. A plain `<a href>` cannot send `X-Client-Id`, so the file is fetched
 * (the client middleware adds the header) and saved from a Blob URL.
 */
export async function downloadReservationsExport(format: ExportFormat): Promise<void> {
  const { data, response } = await api.GET(EXPORT_PATHS[format], {
    params: { header: clientHeader() },
    parseAs: 'blob',
  })

  const blob = data as Blob
  const fileName = fileNameFrom(response.headers.get('content-disposition')) ?? `greencharge-reservations.${format}`

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // Revoke later: some browsers start the download asynchronously.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function fileNameFrom(contentDisposition: string | null): string | undefined {
  if (!contentDisposition) return undefined
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition)
  if (encoded) return decodeURIComponent(encoded[1])
  return /filename="?([^";]+)"?/i.exec(contentDisposition)?.[1]
}
