import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api, unwrap } from '../client'
import { getClientId } from '../clientId'
import type { ApiError } from '../errors'
import { queryKeys } from '../queryKeys'
import type { CreateReservationRequest, Reservation } from '../types'

const clientHeader = () => ({ 'X-Client-Id': getClientId() })

export function useMyReservations() {
  return useQuery({
    queryKey: queryKeys.myReservations,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/reservations/mine', { params: { header: clientHeader() }, signal })),
  })
}

export function useCreateReservation() {
  const queryClient = useQueryClient()

  return useMutation<Reservation, ApiError, CreateReservationRequest>({
    mutationFn: (body) =>
      unwrap(api.POST('/api/reservations', { params: { header: clientHeader() }, body })),
    onSettled: () =>
      // On 409 the slot list is outdated too, so refresh both on error as well.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myReservations }),
        queryClient.invalidateQueries({ queryKey: queryKeys.chargerReservationsAll }),
      ]),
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
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.myReservations, context.previous)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myReservations }),
        queryClient.invalidateQueries({ queryKey: queryKeys.chargerReservationsAll }),
      ]),
  })
}
