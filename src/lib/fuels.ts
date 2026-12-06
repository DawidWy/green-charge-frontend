/** Fuels counted as clean by the API (biomass, nuclear, hydro, wind, solar). */
export const CLEAN_FUELS = ['wind', 'nuclear', 'biomass', 'hydro', 'solar'] as const

/** The remaining fuels reported by the Carbon Intensity API. */
export const OTHER_FUELS = ['gas', 'imports', 'other', 'coal'] as const

export type Fuel = (typeof CLEAN_FUELS)[number] | (typeof OTHER_FUELS)[number]

/**
 * Fixed display order: clean sources first (left of the bar), then the rest.
 * The order never depends on the values, so each fuel keeps its place and colour on every day.
 */
export const FUEL_ORDER: readonly Fuel[] = [...CLEAN_FUELS, ...OTHER_FUELS]

const CLEAN_SET: ReadonlySet<string> = new Set(CLEAN_FUELS)

export function isCleanFuel(fuel: string): boolean {
  return CLEAN_SET.has(fuel)
}

/** CSS colour of a fuel; the values live in index.css (`--fuel-*`) and differ per theme. */
export function fuelColor(fuel: Fuel): string {
  return `var(--fuel-${fuel})`
}

/** `{ fuel, share }` pairs in display order; fuels missing from the response count as 0. */
export function orderedFuels(fuels: Record<string, number>): { fuel: Fuel; share: number }[] {
  return FUEL_ORDER.map((fuel) => ({ fuel, share: fuels[fuel] ?? 0 }))
}
