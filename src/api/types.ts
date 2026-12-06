import type { components } from './schema'

type Schemas = components['schemas']

export type EnergyMix = Schemas['EnergyMixResponse']
export type DailyMix = Schemas['DailyMixResponse']
export type Intervals = Schemas['IntervalsResponse']
export type Interval = Schemas['IntervalResponse']
export type ChargingWindow = Schemas['ChargingWindowResponse']
export type Charger = Schemas['ChargerResponse']
export type ChargerReservations = Schemas['ChargerReservationsResponse']
export type ChargerReservation = Schemas['ChargerReservationResponse']
export type Reservation = Schemas['ReservationResponse']
export type CreateReservationRequest = Schemas['CreateReservationRequest']

/** Charging durations accepted by the API (whole hours). */
export const MIN_HOURS = 1
export const MAX_HOURS = 6
