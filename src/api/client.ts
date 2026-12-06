import createClient, { type Middleware } from 'openapi-fetch'

import { getClientId } from './clientId'
import { ApiError, type ProblemDetails } from './errors'
import type { paths } from './schema'

const CLIENT_ID_HEADER = 'X-Client-Id'

/** Sends the anonymous client id with every request (the API ignores it where it is not needed). */
const clientIdMiddleware: Middleware = {
  onRequest({ request }) {
    request.headers.set(CLIENT_ID_HEADER, getClientId())
    return request
  },
}

/** Turns every non-2xx response (ProblemDetails or not) and every network failure into an {@link ApiError}. */
const errorMiddleware: Middleware = {
  async onResponse({ response }) {
    if (response.ok) return response

    throw await toApiError(response)
  },
  onError({ error }) {
    if (error instanceof ApiError) return error
    // Aborts (e.g. TanStack Query cancelling a stale request) must stay AbortErrors.
    if (error instanceof DOMException && error.name === 'AbortError') return error
    return ApiError.network(error)
  },
}

async function toApiError(response: Response): Promise<ApiError> {
  const contentType = response.headers.get('content-type') ?? ''

  if (contentType.includes('json')) {
    try {
      const body: unknown = await response.json()
      if (body && typeof body === 'object') {
        return ApiError.fromProblem(body as ProblemDetails, response.status)
      }
    } catch {
      // Invalid JSON: fall through to a status-based error.
    }
  }

  return ApiError.fromStatus(response.status, response.statusText)
}

/** Empty in development: requests go to `/api` on the Vite dev server, which proxies them to the backend. */
const baseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export const api = createClient<paths>({ baseUrl })
api.use(clientIdMiddleware, errorMiddleware)

/**
 * Unwraps an openapi-fetch result. Errors are already thrown by the middleware,
 * so a missing `data` here only means an empty body (e.g. 204).
 */
export async function unwrap<T>(request: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await request
  if (error !== undefined) throw ApiError.fromStatus(response.status, response.statusText)
  return data as T
}
