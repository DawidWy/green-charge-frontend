import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { apiUrl } from '../test/api'
import { problem } from '../test/handlers'
import { server } from '../test/server'
import { api, unwrap } from './client'
import { ApiError, ErrorCodes, isApiError } from './errors'

async function failure(request: Promise<unknown>): Promise<ApiError> {
  const error = await request.then(
    () => undefined,
    (e: unknown) => e,
  )
  if (!isApiError(error)) throw new Error(`Expected an ApiError, got ${String(error)}`)
  return error
}

describe('ApiError.fromProblem', () => {
  it('keeps code, title, status and detail and exposes the extensions', () => {
    const error = ApiError.fromProblem(
      {
        type: 'about:blank',
        title: 'Conflict',
        status: 409,
        detail: 'Taken.',
        code: 'RESERVATION_CONFLICT',
        conflicts: [{ start: '2026-12-06T03:00:00Z', end: '2026-12-06T05:00:00Z' }],
        nextFreeStart: '2026-12-06T05:00:00Z',
        traceId: 'abc',
      },
      409,
    )

    expect(error).toMatchObject({ code: 'RESERVATION_CONFLICT', title: 'Conflict', status: 409, detail: 'Taken.' })
    expect(error.conflicts).toEqual([{ start: '2026-12-06T03:00:00Z', end: '2026-12-06T05:00:00Z' }])
    expect(error.nextFreeStart).toBe('2026-12-06T05:00:00Z')
    expect(error.traceId).toBe('abc')
    expect(error.extra).not.toHaveProperty('title')
  })

  it('lists every broken rule of a 400', () => {
    const error = ApiError.fromProblem(
      { status: 400, code: 'BAD_REQUEST', errors: [{ code: 'START_IN_PAST', message: 'In the past.' }] },
      400,
    )
    expect(error.errors).toEqual([{ code: 'START_IN_PAST', message: 'In the past.' }])
    expect(error.conflicts).toEqual([])
  })

  it('without a code uses SERVER_ERROR for 5xx and UNKNOWN_ERROR otherwise', () => {
    expect(ApiError.fromProblem({ title: 'Oops' }, 502).code).toBe(ErrorCodes.ServerError)
    expect(ApiError.fromProblem({ title: 'Nope' }, 418).code).toBe(ErrorCodes.Unknown)
  })
})

describe('API client error handling', () => {
  it('turns ProblemDetails into an ApiError with the API code', async () => {
    server.use(http.get(apiUrl('/api/chargers'), () => problem(404, 'CHARGER_NOT_FOUND', 'Not Found')))

    const error = await failure(unwrap(api.GET('/api/chargers')))
    expect(error).toMatchObject({ code: 'CHARGER_NOT_FOUND', status: 404 })
  })

  it('maps a non-JSON 5xx (e.g. a proxy page) to SERVER_ERROR', async () => {
    server.use(http.get(apiUrl('/api/chargers'), () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502, headers: { 'Content-Type': 'text/html' } })))

    const error = await failure(unwrap(api.GET('/api/chargers')))
    expect(error).toMatchObject({ code: ErrorCodes.ServerError, status: 502 })
  })

  it('maps a network failure to NETWORK_ERROR', async () => {
    server.use(http.get(apiUrl('/api/chargers'), () => HttpResponse.error()))

    const error = await failure(unwrap(api.GET('/api/chargers')))
    expect(error).toMatchObject({ code: ErrorCodes.NetworkError, status: 0 })
  })

  it('sends the X-Client-Id header with every request', async () => {
    let header: string | null = null
    server.use(
      http.get(apiUrl('/api/chargers'), ({ request }) => {
        header = request.headers.get('X-Client-Id')
        return HttpResponse.json([])
      }),
    )

    await unwrap(api.GET('/api/chargers'))
    expect(header).toMatch(/^[0-9a-f-]{36}$/)
  })
})
