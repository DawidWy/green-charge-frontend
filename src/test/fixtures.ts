import type { Charger, DailyMix, EnergyMix, Interval, Intervals } from '../api/types'

/** The fake clock of every test: Saturday 2026-12-05 10:00 UTC (winter, UK time = UTC), as the backend fixture. */
export const TEST_NOW = new Date('2026-12-05T10:00:00Z')

export const FETCHED_AT = '2026-12-05T09:45:00Z'

const SLOT_MS = 30 * 60_000
const FIRST_INTERVAL = Date.parse('2026-12-05T00:00:00Z')
/** Today and tomorrow are complete (48 each), the day after ends at 17:00 (34), like the real forecast. */
const INTERVAL_COUNT = 48 + 48 + 34

const fuels = (clean: number): Record<string, number> => ({
  wind: clean * 0.6,
  nuclear: clean * 0.25,
  biomass: clean * 0.1,
  hydro: clean * 0.03,
  solar: clean * 0.02,
  gas: (100 - clean) * 0.8,
  imports: (100 - clean) * 0.15,
  other: (100 - clean) * 0.05,
  coal: 0,
})

/** Clean share of the i-th half hour: windy nights, calmer afternoons. */
export function cleanShareAt(index: number): number {
  return Math.round((55 + 25 * Math.cos((index / 48) * 2 * Math.PI)) * 100) / 100
}

export const intervals: Interval[] = Array.from({ length: INTERVAL_COUNT }, (_, i) => {
  const from = FIRST_INTERVAL + i * SLOT_MS
  const cleanShare = cleanShareAt(i)
  return {
    from: new Date(from).toISOString(),
    to: new Date(from + SLOT_MS).toISOString(),
    cleanShare,
    mix: fuels(cleanShare),
  }
})

export const intervalsResponse: Intervals = { intervals, fetchedAt: FETCHED_AT, isStale: false }

function day(date: string, cleanShare: number, intervalCount: number, isCleanest = false): DailyMix {
  return {
    date,
    fuels: fuels(cleanShare),
    cleanShare,
    intervalCount,
    expectedIntervalCount: 48,
    isComplete: intervalCount === 48,
    isCleanest,
  }
}

export const energyMix: EnergyMix = {
  days: [day('2026-12-05', 52.4, 48), day('2026-12-06', 68.9, 48, true), day('2026-12-07', 47.1, 34)],
  fetchedAt: FETCHED_AT,
  isStale: false,
}

export const chargers: Charger[] = [
  { id: 1, name: 'Charger A1', location: 'London', powerKw: 50, connectorType: 'CCS' },
  { id: 2, name: 'Charger A2', location: 'London', powerKw: 22, connectorType: 'Type 2' },
  { id: 3, name: 'Charger B1', location: 'Manchester', powerKw: 150, connectorType: 'CCS' },
]

/** Another browser, for reservations that are not "mine". */
export const OTHER_CLIENT_ID = '00000000-0000-4000-8000-000000000099'
