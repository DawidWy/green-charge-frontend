/** Origin of the API in tests (`VITE_API_BASE_URL` in vite.config.ts). */
export const API = 'http://api.test'

/** Full URL of an API path, for MSW handlers. */
export const apiUrl = (path: string) => `${API}${path}`
