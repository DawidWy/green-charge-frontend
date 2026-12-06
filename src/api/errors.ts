/** Error codes from the API (`code` in ProblemDetails) plus client-side ones. */
export const ErrorCodes = {
  InvalidDuration: 'INVALID_DURATION',
  StartInPast: 'START_IN_PAST',
  StartNotAligned: 'START_NOT_ALIGNED',
  ChargingWindowNotFound: 'CHARGING_WINDOW_NOT_FOUND',
  CarbonApiUnavailable: 'CARBON_API_UNAVAILABLE',
  MissingClientId: 'MISSING_CLIENT_ID',
  InvalidClientId: 'INVALID_CLIENT_ID',
  InvalidRange: 'INVALID_RANGE',
  ChargerNotFound: 'CHARGER_NOT_FOUND',
  ReservationNotFound: 'RESERVATION_NOT_FOUND',
  ReservationConflict: 'RESERVATION_CONFLICT',
  ReservationAlreadyStarted: 'RESERVATION_ALREADY_STARTED',
  BadRequest: 'BAD_REQUEST',
  // Client-side: no response, or a response without a `code`.
  NetworkError: 'NETWORK_ERROR',
  ServerError: 'SERVER_ERROR',
  Unknown: 'UNKNOWN_ERROR',
} as const

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]

/** One broken reservation rule (`errors[]` of a 400). */
export interface RuleViolation {
  code: string
  message: string
}

/** A colliding reservation (`conflicts[]` of a 409 RESERVATION_CONFLICT). */
export interface ConflictRange {
  start: string
  end: string
}

/** RFC 7807 body as returned by the API: standard fields plus `code` and extensions. */
export interface ProblemDetails {
  type?: string | null
  title?: string | null
  status?: number | null
  detail?: string | null
  instance?: string | null
  code?: string
  [extension: string]: unknown
}

/**
 * Every failed API call rejects with this. `code` is stable and used for translations
 * (`errors.<code>` in i18n); `extra` holds the remaining ProblemDetails extensions.
 */
export class ApiError extends Error {
  readonly code: string
  readonly title: string
  readonly status: number
  readonly detail?: string
  readonly extra: Readonly<Record<string, unknown>>

  constructor(init: { code: string; title: string; status: number; detail?: string; extra?: Record<string, unknown> }) {
    super(init.detail ?? init.title)
    this.name = 'ApiError'
    this.code = init.code
    this.title = init.title
    this.status = init.status
    this.detail = init.detail
    this.extra = init.extra ?? {}
  }

  /** Every broken rule of a validation error; empty otherwise. */
  get errors(): RuleViolation[] {
    return Array.isArray(this.extra.errors) ? (this.extra.errors as RuleViolation[]) : []
  }

  /** Reservations that collide with the requested slot (409 RESERVATION_CONFLICT). */
  get conflicts(): ConflictRange[] {
    return Array.isArray(this.extra.conflicts) ? (this.extra.conflicts as ConflictRange[]) : []
  }

  /** Earliest start at which the same reservation fits (409 RESERVATION_CONFLICT). */
  get nextFreeStart(): string | undefined {
    return typeof this.extra.nextFreeStart === 'string' ? this.extra.nextFreeStart : undefined
  }

  get traceId(): string | undefined {
    return typeof this.extra.traceId === 'string' ? this.extra.traceId : undefined
  }

  static fromProblem(problem: ProblemDetails, status: number): ApiError {
    const resolvedStatus = problem.status ?? status
    const extra = Object.fromEntries(
      Object.entries(problem).filter(([key]) => !STANDARD_FIELDS.has(key)),
    )

    return new ApiError({
      code: problem.code ?? fallbackCode(resolvedStatus),
      title: problem.title ?? `HTTP ${resolvedStatus}`,
      status: resolvedStatus,
      detail: problem.detail ?? undefined,
      extra,
    })
  }

  static fromStatus(status: number, statusText: string): ApiError {
    return new ApiError({ code: fallbackCode(status), title: statusText || `HTTP ${status}`, status })
  }

  static network(cause: unknown): ApiError {
    const error = new ApiError({
      code: ErrorCodes.NetworkError,
      title: 'Network error',
      status: 0,
      detail: cause instanceof Error ? cause.message : undefined,
    })
    error.cause = cause
    return error
  }
}

const STANDARD_FIELDS = new Set(['type', 'title', 'status', 'detail', 'instance', 'code'])

function fallbackCode(status: number): ErrorCode {
  return status >= 500 ? ErrorCodes.ServerError : ErrorCodes.Unknown
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
