import type { TFunction } from 'i18next'

import { ErrorCodes, isApiError } from '../api/errors'
import type pl from './locales/pl.json'

type ErrorKey = `errors.${keyof (typeof pl)['errors']}`

/** Translated message for any error: `errors.<code>` for known codes, the API detail/title otherwise. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (!isApiError(error)) return t(`errors.${ErrorCodes.Unknown}`)

  const key = `errors.${error.code}` as ErrorKey
  return t(key, { defaultValue: error.detail ?? error.title })
}
