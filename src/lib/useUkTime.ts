import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { currentLanguage } from '../i18n'
import {
  formatCalendarDate,
  formatUkDate,
  formatUkDateTime,
  formatUkRange,
  formatUkTime,
  withUkLabel,
} from './time'

type DateInput = Date | string | number

/** UK-time formatters bound to the current language; re-render on language change. */
export function useUkTime() {
  // useTranslation re-renders on language change, so `language` is always current.
  const { t } = useTranslation()
  const language = currentLanguage()
  const ukLabel = t('time.ukLabel')

  return useMemo(
    () => ({
      ukLabel,
      time: (value: DateInput) => formatUkTime(value, language),
      date: (value: DateInput) => formatUkDate(value, language),
      dateTime: (value: DateInput) => formatUkDateTime(value, language),
      range: (start: DateInput, end: DateInput) => formatUkRange(start, end, language),
      calendarDate: (isoDate: string, pattern?: string) => formatCalendarDate(isoDate, language, pattern),
      /** Adds "(czas UK)" / "(UK time)". */
      labelled: (text: string) => withUkLabel(text, ukLabel),
    }),
    [language, ukLabel],
  )
}
