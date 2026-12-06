import { addDays, addHours, startOfDay } from 'date-fns'
import { tz } from '@date-fns/tz'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { Interval } from '../../api'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { currentLanguage } from '../../i18n'
import { formatPercent } from '../../lib/format'
import { UK_TIME_ZONE, ukDateKey } from '../../lib/time'
import { useUkTime } from '../../lib/useUkTime'

const inUk = tz(UK_TIME_ZONE)
/** Narrow screens get a tick every 12 h so the day labels at midnight are never dropped. */
const NARROW_QUERY = '(max-width: 639px)'

interface Point {
  /** Interval start, ms since epoch. */
  x: number
  to: number
  clean: number
}

/** Every `stepHours` in UK time between `from` and `to`, so ticks land on 00:00, 06:00, 12:00, 18:00 even across DST. */
function ukTicks(from: number, to: number, stepHours: number): { ticks: number[]; midnights: number[] } {
  const ticks: number[] = []
  const midnights: number[] = []
  for (let day = startOfDay(from, { in: inUk }); day.getTime() <= to; day = addDays(day, 1, { in: inUk })) {
    if (day.getTime() >= from) midnights.push(day.getTime())
    for (let h = 0; h < 24; h += stepHours) {
      const tick = addHours(day, h).getTime()
      if (tick >= from && tick <= to) ticks.push(tick)
    }
  }
  return { ticks, midnights }
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) {
  const { t } = useTranslation()
  const time = useUkTime()
  const point = payload?.[0]?.payload as Point | undefined
  if (!active || !point) return null

  return (
    <div className="chart-tooltip">
      <p className="muted">{time.labelled(time.range(point.x, point.to))}</p>
      <p>
        {t('pages.energyMix.tooltipClean')}: <strong>{formatPercent(point.clean, currentLanguage())}</strong>
      </p>
    </div>
  )
}

/** Clean energy share every 30 minutes across the forecast, with a "now" marker. */
export function CleanShareChart({ intervals, now }: { intervals: Interval[]; now: number }) {
  const { t } = useTranslation()
  const time = useUkTime()
  const language = currentLanguage()
  const narrow = useMediaQuery(NARROW_QUERY)

  const data = useMemo<Point[]>(
    () => intervals.map((i) => ({ x: Date.parse(i.from), to: Date.parse(i.to), clean: i.cleanShare })),
    [intervals],
  )

  if (data.length === 0) return null

  const from = data[0].x
  const to = data[data.length - 1].to
  const { ticks, midnights } = ukTicks(from, to, narrow ? 12 : 6)
  const showNow = now >= from && now <= to

  const tickLabel = (value: number) =>
    midnights.includes(value) ? time.calendarDate(ukDateKey(value), 'EEE d') : time.time(value)

  return (
    <figure className="card chart-card">
      <figcaption className="chart-card__caption">
        <h2 className="chart-card__title">{t('pages.energyMix.chartTitle')}</h2>
        <p className="muted">{t('pages.energyMix.chartDescription', { ukLabel: time.ukLabel })}</p>
      </figcaption>

      <div className="chart-card__plot">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 20, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="x"
              type="number"
              scale="time"
              domain={[from, to]}
              ticks={ticks}
              tickFormatter={tickLabel}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              minTickGap={8}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v: number) => formatPercent(v, language, 0)}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={44}
            />

            {midnights.map((m) => (
              <ReferenceLine key={m} x={m} stroke="var(--border)" strokeDasharray="4 4" />
            ))}

            {showNow && (
              <ReferenceLine
                x={now}
                stroke="var(--text)"
                strokeWidth={1.5}
                label={{ value: t('pages.energyMix.now'), position: 'top', fill: 'var(--text)', fontSize: 12, fontWeight: 600 }}
              />
            )}

            <Tooltip
              content={(props) => <ChartTooltip active={props.active} payload={props.payload} />}
              cursor={{ stroke: 'var(--text-muted)', strokeDasharray: '3 3' }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="clean"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2, fill: 'var(--accent)' }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
