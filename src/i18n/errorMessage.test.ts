import type { TFunction } from 'i18next'
import { afterEach, describe, expect, it } from 'vitest'

import { ApiError, ErrorCodes } from '../api/errors'
import i18n, { changeLanguage } from './index'
import { errorMessage } from './errorMessage'
import en from './locales/en.json'
import pl from './locales/pl.json'

// Bound, so it always translates into the language that is current at call time.
const t = i18n.t.bind(i18n) as unknown as TFunction

/** All leaf keys of a locale ("pages.energyMix.title", …). */
function keys(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === 'object' ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  )
}

const apiError = (code: string, extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {}) =>
  new ApiError({ code, title: 'Conflict', status: 409, ...extra })

describe('error map (errors.<code>)', () => {
  afterEach(() => changeLanguage('pl'))

  it.each(Object.values(ErrorCodes))('has a Polish and an English message for %s', (code) => {
    expect(pl.errors).toHaveProperty(code)
    expect(en.errors).toHaveProperty(code)
  })

  it('both languages have the same keys (plural forms aside)', () => {
    // Polish has more plural forms (_few, _many) than English.
    const normalized = (locale: object) => [...new Set(keys(locale).map((k) => k.replace(/_(zero|one|two|few|many|other)$/, '')))].sort()
    expect(normalized(en)).toEqual(normalized(pl))
  })

  it('translates a known code in the current language', async () => {
    expect(errorMessage(apiError(ErrorCodes.ReservationConflict), t)).toBe(pl.errors.RESERVATION_CONFLICT)

    await changeLanguage('en')
    expect(errorMessage(apiError(ErrorCodes.ReservationConflict), t)).toBe(en.errors.RESERVATION_CONFLICT)
  })

  it('falls back to the API detail, then the title, for an unknown code', () => {
    expect(errorMessage(apiError('NEW_RULE', { detail: 'Detail from the API.' }), t)).toBe('Detail from the API.')
    expect(errorMessage(apiError('NEW_RULE'), t)).toBe('Conflict')
  })

  it('uses the generic message for anything that is not an ApiError', () => {
    expect(errorMessage(new TypeError('boom'), t)).toBe(pl.errors.UNKNOWN_ERROR)
    expect(errorMessage(undefined, t)).toBe(pl.errors.UNKNOWN_ERROR)
  })
})
