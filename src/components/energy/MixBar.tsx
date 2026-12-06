import { useTranslation } from 'react-i18next'

import { currentLanguage } from '../../i18n'
import { formatPercent } from '../../lib/format'
import { fuelColor, isCleanFuel, orderedFuels } from '../../lib/fuels'

/** A 100% horizontal bar of the day's mix: clean sources in greens on the left, the rest in greys. */
export function MixBar({ fuels, cleanShare }: { fuels: Record<string, number>; cleanShare: number }) {
  const { t } = useTranslation()
  const language = currentLanguage()
  const segments = orderedFuels(fuels).filter(({ share }) => share > 0)
  const total = segments.reduce((sum, { share }) => sum + share, 0)

  if (total === 0) return <div className="mix-bar mix-bar--empty" aria-hidden="true" />

  return (
    <div
      className="mix-bar"
      role="img"
      aria-label={t('pages.energyMix.barLabel', { value: formatPercent(cleanShare, language) })}
    >

      {segments.map(({ fuel, share }) => (
        <div
          key={fuel}
          className={`mix-bar__segment${isCleanFuel(fuel) ? ' mix-bar__segment--clean' : ''}`}
          style={{ flexGrow: share, background: fuelColor(fuel) }}
          title={`${t(`fuels.${fuel}`)}: ${formatPercent(share, language)}`}
        />
      ))}

    </div>
  )
}
