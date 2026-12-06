import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { Charger } from '../../api'
import { currentLanguage } from '../../i18n'
import { PlugIcon } from '../icons'
import { ToggleGroup, type ToggleOption } from '../ToggleGroup'

const ALL = ''

/** The place part of a location ("Level -1, bay 12" → "Level -1"), used as the filter. */
function chargerArea(charger: Pick<Charger, 'location'>): string {
  return charger.location.split(',')[0].trim()
}

interface ChargerListProps {
  chargers: readonly Charger[]
  selectedId: number | undefined
  onSelect: (charger: Charger) => void
}

export function ChargerList({ chargers, selectedId, onSelect }: ChargerListProps) {
  const { t } = useTranslation()
  const [area, setArea] = useState(ALL)
  const numberFormat = new Intl.NumberFormat(currentLanguage() === 'pl' ? 'pl-PL' : 'en-GB')

  const areas = useMemo(() => [...new Set(chargers.map(chargerArea))], [chargers])
  const options: ToggleOption<string>[] = [
    { value: ALL, label: t('pages.chargers.allAreas') },
    ...areas.map((value) => ({ value, label: value })),
  ]
  const visible = area === ALL ? chargers : chargers.filter((c) => chargerArea(c) === area)

  return (
    <section className="chargers" aria-labelledby="chargers-title">
      <div className="chargers__header">
        <h2 id="chargers-title" className="section-title">
          {t('pages.chargers.listTitle')}
        </h2>
        {areas.length > 1 && (
          <ToggleGroup
            className="chargers__filter"
            options={options}
            value={area}
            onChange={setArea}
            label={t('pages.chargers.areaFilter')}
          />
        )}
      </div>

      <ul className="charger-grid">
        {visible.map((charger) => {
          const selected = charger.id === selectedId
          return (
            <li key={charger.id}>
              <button
                type="button"
                className="card charger-card"
                aria-pressed={selected}
                onClick={() => onSelect(charger)}
              >
                <span className="charger-card__icon" aria-hidden="true">
                  <PlugIcon />
                </span>
                <span className="charger-card__body">
                  <span className="charger-card__name">{charger.name}</span>
                  <span className="muted">{charger.location}</span>
                  <span className="charger-card__specs">
                    <span className="badge badge--info">
                      {t('pages.chargers.power', { value: numberFormat.format(charger.powerKw) })}
                    </span>
                    <span className="badge badge--info">{charger.connectorType}</span>
                    {selected && <span className="badge badge--accent">{t('pages.chargers.selected')}</span>}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
