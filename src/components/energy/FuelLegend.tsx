import { useTranslation } from 'react-i18next'

import { CLEAN_FUELS, fuelColor, OTHER_FUELS, type Fuel } from '../../lib/fuels'

function LegendGroup({ title, fuels }: { title: string; fuels: readonly Fuel[] }) {
  const { t } = useTranslation()

  return (
    <div className="fuel-legend__group">
      <span className="fuel-legend__title">{title}</span>
      <ul className="fuel-legend__list">

        {fuels.map((fuel) => (
          <li key={fuel} className="fuel-legend__item">
            <span className="fuel-legend__swatch" style={{ background: fuelColor(fuel) }} aria-hidden="true" />
            {t(`fuels.${fuel}`)}
          </li>
        ))}

      </ul>
    </div>
  )
}

/** Shared key for the mix bars: the same fuel has the same colour on every day. */
export function FuelLegend() {
  const { t } = useTranslation()

  return (
    <div className="fuel-legend">
      <LegendGroup title={t('pages.energyMix.cleanSources')} fuels={CLEAN_FUELS} />
      <LegendGroup title={t('pages.energyMix.otherSources')} fuels={OTHER_FUELS} />
    </div>
  )
}
