import { useTranslation } from 'react-i18next'

import type { DailyMix } from '../../api'
import { currentLanguage } from '../../i18n'
import { formatPercent } from '../../lib/format'
import { FUEL_ORDER, fuelColor, isCleanFuel } from '../../lib/fuels'
import { useUkTime } from '../../lib/useUkTime'
import s from './FuelTable.module.css'

/** Collapsible table of every fuel's average share, one column per day. */
export function FuelTable({ days }: { days: DailyMix[] }) {
  const { t } = useTranslation()
  const language = currentLanguage()
  const time = useUkTime()

  const cell = (day: DailyMix, value: number) =>
    day.intervalCount === 0 ? '—' : formatPercent(value, language)

  return (
    <details className={s.details}>
      <summary className={s.summary}>{t('pages.energyMix.tableToggle')}</summary>

      <div className={s.scroll}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">{t('pages.energyMix.fuel')}</th>

              {days.map((day) => (
                <th key={day.date} scope="col" className={s.num}>
                  {time.calendarDate(day.date, 'EEE d MMM')}
                </th>
              ))}

            </tr>
          </thead>
          <tbody>

            {FUEL_ORDER.map((fuel) => (
              <tr key={fuel}>
                <th scope="row">
                  <span className={s.swatch} style={{ background: fuelColor(fuel) }} aria-hidden="true" />
                  {t(`fuels.${fuel}`)}
                  {isCleanFuel(fuel) && <span className="visually-hidden"> ({t('pages.energyMix.clean')})</span>}
                </th>

                {days.map((day) => (
                  <td key={day.date} className={s.num}>{cell(day, day.fuels[fuel] ?? 0)}</td>
                ))}

              </tr>
            ))}

          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t('pages.energyMix.cleanTotal')}</th>

              {days.map((day) => (
                <td key={day.date} className={s.num}>{cell(day, day.cleanShare)}</td>
              ))}

            </tr>
          </tfoot>
        </table>
      </div>
    </details>
  )
}
