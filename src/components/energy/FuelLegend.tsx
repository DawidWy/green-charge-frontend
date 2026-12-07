import { useTranslation } from 'react-i18next'

import { CLEAN_FUELS, fuelColor, OTHER_FUELS, type Fuel } from '../../lib/fuels'
import s from './FuelLegend.module.css'

function LegendGroup({ title, fuels }: { title: string; fuels: readonly Fuel[] }) {
  const { t } = useTranslation()

  return (
    <div className={s.group}>
      <span className={s.title}>{title}</span>
      <ul className={s.list}>

        {fuels.map((fuel) => (
          <li key={fuel} className={s.item}>
            <span className={s.swatch} style={{ background: fuelColor(fuel) }} aria-hidden="true" />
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
    <div className={s.legend}>
      <LegendGroup title={t('pages.energyMix.cleanSources')} fuels={CLEAN_FUELS} />
      <LegendGroup title={t('pages.energyMix.otherSources')} fuels={OTHER_FUELS} />
    </div>
  )
}
