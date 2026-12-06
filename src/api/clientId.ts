const STORAGE_KEY = 'gc-client-id'

let cached: string | null = null

/**
 * Anonymous client identifier sent as `X-Client-Id`. Generated once per browser and kept in localStorage,
 * so "my reservations" survive reloads. Falls back to an in-memory id when storage is unavailable.
 */
export function getClientId(): string {
  if (cached) return cached

  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return (cached = stored)

    cached = crypto.randomUUID()
    localStorage.setItem(STORAGE_KEY, cached)
  } catch {
    cached ??= crypto.randomUUID()
  }

  return cached
}
