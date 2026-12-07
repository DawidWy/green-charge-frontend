import { useTranslation } from 'react-i18next'

import { currentLanguage } from '../../i18n'
import { formatPercent } from '../../lib/format'
import { fuelColor, orderedFuels } from '../../lib/fuels'
import s from './MixBar.module.css'

/** A 100% horizontal bar of the day's mix: clean sources in greens on the left, the rest in greys. */
export function MixBar({ fuels, cleanShare }: { fuels: Record<string, number>; cleanShare: number }) {
  const { t } = useTranslation()
  const language = currentLanguage()
  const segments = orderedFuels(fuels).filter(({ share }) => share > 0)
  const total = segments.reduce((sum, { share }) => sum + share, 0)

  if (total === 0) return <div className={s.empty} aria-hidden="true" />

  return (
    <div
      className={s.bar}
      role="img"
      aria-label={t('pages.energyMix.barLabel', { value: formatPercent(cleanShare, language) })}
    >

      {segments.map(({ fuel, share }) => (
        <div
          key={fuel}
          className={s.segment}
          style={{ flexGrow: share, background: fuelColor(fuel) }}
          title={`${t(`fuels.${fuel}`)}: ${formatPercent(share, language)}`}
        />
      ))}

    </div>
  )
}
