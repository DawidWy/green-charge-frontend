import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { api, unwrap } from '../client'
import { queryKeys } from '../queryKeys'
import { MAX_HOURS, MIN_HOURS } from '../types'

/** The forecast is refreshed every 30 minutes upstream; the API caches it too. */
const FORECAST_STALE_TIME = 5 * 60_000

export function useEnergyMix() {
  return useQuery({
    queryKey: queryKeys.energyMix,
    queryFn: ({ signal }) => unwrap(api.GET('/api/energy-mix', { signal })),
    staleTime: FORECAST_STALE_TIME,
  })
}

export function useIntervals() {
  return useQuery({
    queryKey: queryKeys.intervals,
    queryFn: ({ signal }) => unwrap(api.GET('/api/energy-mix/intervals', { signal })),
    staleTime: FORECAST_STALE_TIME,
  })
}

/**
 * Cleanest window of `hours` (1–6); with `chargerId`, only times that charger is free. Disabled for durations
 * the API would reject. Keeps showing the previous result while new parameters load (`isPlaceholderData`).
 */
export function useChargingWindow(hours: number, chargerId?: number) {
  const valid = Number.isInteger(hours) && hours >= MIN_HOURS && hours <= MAX_HOURS

  return useQuery({
    queryKey: queryKeys.chargingWindow(hours, chargerId),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/charging-window', { params: { query: { hours, chargerId } }, signal })),
    enabled: valid,
    staleTime: FORECAST_STALE_TIME,
    placeholderData: keepPreviousData,
  })
}
