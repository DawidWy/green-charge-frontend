import { useTranslation } from 'react-i18next'

import type { DailyMix } from '../../api'
import { currentLanguage } from '../../i18n'
import { formatPercent } from '../../lib/format'
import { cx } from '../../lib/cx'
import { useUkTime } from '../../lib/useUkTime'
import badge from '../../styles/badge.module.css'
import { ClockIcon, LeafIcon } from '../icons'
import s from './DayMixCard.module.css'
import { MixBar } from './MixBar'

export type RelativeDay = 'today' | 'tomorrow' | 'dayAfter'

interface DayMixCardProps {
  day: DailyMix
  relativeDay?: RelativeDay
  /** End of the forecast within this day (ISO), shown when the day is incomplete. */
  forecastEnd?: string
}

export function DayMixCard({ day, relativeDay, forecastEnd }: DayMixCardProps) {
  const { t } = useTranslation()
  const language = currentLanguage()
  const time = useUkTime()
  const hasData = day.intervalCount > 0
  const titleId = `day-${day.date}`

  return (
    <article className={cx(s.card, day.isCleanest && s.cleanest)} aria-labelledby={titleId}>
      <header className={s.header}>
        <h2 id={titleId} className={s.title}>
          {relativeDay ? t(`pages.energyMix.relative.${relativeDay}`) : time.calendarDate(day.date, 'EEEE')}
          <span className={cx(s.date, 'muted')}>{time.calendarDate(day.date, 'd MMMM')}</span>
        </h2>

        {day.isCleanest && (
          <span className={badge.accent}>
            <LeafIcon width={14} height={14} />
            {t('pages.energyMix.cleanest')}
          </span>
        )}

      </header>

      <p className={s.value}>
        <span className={s.percent}>{hasData ? formatPercent(day.cleanShare, language) : '—'}</span>
        <span className="muted">{t('pages.energyMix.cleanEnergy')}</span>
      </p>

      <MixBar fuels={day.fuels} cleanShare={day.cleanShare} />

      {!day.isComplete && (
        <p className={s.partial}>
          <ClockIcon width={14} height={14} />
          <span>
            <strong>{t('pages.energyMix.partial')}</strong>
            {' · '}
            {!hasData
              ? t('pages.energyMix.noForecast')
              : forecastEnd
                ? t('pages.energyMix.partialUntil', {
                    time: time.labelled(time.time(forecastEnd)),
                    n: day.intervalCount,
                    expected: day.expectedIntervalCount,
                  })
                : t('pages.energyMix.partialCount', {
                    n: day.intervalCount,
                    expected: day.expectedIntervalCount,
                  })}
          </span>
        </p>
      )}

    </article>
  )
}
