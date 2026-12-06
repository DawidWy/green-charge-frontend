import type { Language } from '../i18n'

const LOCALE_TAGS: Record<Language, string> = { pl: 'pl-PL', en: 'en-GB' }

/** A value already in percent (0–100): "54,2%" / "54.2%". */
export function formatPercent(value: number, language: Language, fractionDigits = 1): string {
  return new Intl.NumberFormat(LOCALE_TAGS[language], {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value / 100)
}
