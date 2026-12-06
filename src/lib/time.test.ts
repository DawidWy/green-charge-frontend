import { describe, expect, it } from 'vitest'

import {
  formatCalendarDate,
  formatUkDate,
  formatUkDateTime,
  formatUkRange,
  formatUkTime,
  toUk,
  ukDateKey,
  withUkLabel,
} from './time'

describe('lib/time', () => {
  describe('formatUkTime', () => {
    it('shows GMT in winter and BST (UTC+1) in summer', () => {
      expect(formatUkTime('2026-12-05T14:30:00Z', 'pl')).toBe('14:30')
      expect(formatUkTime('2026-07-01T14:30:00Z', 'pl')).toBe('15:30')
    })

    it('accepts Date, ISO string and epoch milliseconds', () => {
      const instant = '2026-12-05T08:00:00Z'
      expect(formatUkTime(new Date(instant), 'en')).toBe('08:00')
      expect(formatUkTime(Date.parse(instant), 'en')).toBe('08:00')
    })
  })

  it('formatUkDate uses the language for day and month names', () => {
    expect(formatUkDate('2026-12-05T12:00:00Z', 'pl')).toBe('sobota, 5 grudnia')
    expect(formatUkDate('2026-12-05T12:00:00Z', 'en')).toBe('Saturday, 5 December')
  })

  it('formatUkDate takes the UK day, not the UTC day, in summer', () => {
    // 23:30 UTC on 1 July is already 00:30 on 2 July in London.
    expect(formatUkDate('2026-07-01T23:30:00Z', 'en')).toBe('Thursday, 2 July')
  })

  it('formatUkDateTime is short: day, month and time', () => {
    expect(formatUkDateTime('2026-12-06T22:30:00Z', 'pl')).toBe('6 gru, 22:30')
    expect(formatUkDateTime('2026-12-06T22:30:00Z', 'en')).toBe('6 Dec, 22:30')
  })

  describe('formatUkRange', () => {
    it('within one day shows the date once', () => {
      expect(formatUkRange('2026-12-06T02:00:00Z', '2026-12-06T05:00:00Z', 'pl')).toBe('6 gru, 02:00–05:00')
    })

    it('ending exactly at midnight shows 24:00 instead of the next date', () => {
      expect(formatUkRange('2026-12-06T21:00:00Z', '2026-12-07T00:00:00Z', 'pl')).toBe('6 gru, 21:00–24:00')
    })

    it('across midnight shows both dates', () => {
      expect(formatUkRange('2026-12-06T22:30:00Z', '2026-12-07T02:30:00Z', 'pl')).toBe('6 gru, 22:30 – 7 gru, 02:30')
    })

    it('over the spring clock change shows wall-clock times (1 h in UTC, 2 h on the clock)', () => {
      // 29 March 2026: 01:00 GMT → 02:00 BST.
      expect(formatUkRange('2026-03-29T00:30:00Z', '2026-03-29T01:30:00Z', 'en')).toBe('29 Mar, 00:30–02:30')
    })
  })

  it('formatCalendarDate formats an API date without shifting it', () => {
    expect(formatCalendarDate('2026-12-06', 'pl')).toBe('niedziela, 6 grudnia')
    expect(formatCalendarDate('2026-12-06', 'en', 'd MMMM')).toBe('6 December')
    expect(formatCalendarDate('2026-03-29', 'en')).toBe('Sunday, 29 March')
  })

  it('ukDateKey groups instants by UK calendar day', () => {
    expect(ukDateKey('2026-12-05T23:59:00Z')).toBe('2026-12-05')
    expect(ukDateKey('2026-07-01T23:30:00Z')).toBe('2026-07-02')
  })

  it('toUk exposes UK wall-clock fields', () => {
    const summer = toUk('2026-07-01T23:30:00Z')
    expect([summer.getDate(), summer.getHours(), summer.getMinutes()]).toEqual([2, 0, 30])
  })

  it('withUkLabel appends the zone label', () => {
    expect(withUkLabel('14:30', 'czas UK')).toBe('14:30 (czas UK)')
  })
})
