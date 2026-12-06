import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { apiUrl } from '../test/api'
import { requestsTo } from '../test/db'
import { chargingWindow } from '../test/handlers'
import { renderApp } from '../test/render'
import { server } from '../test/server'

const resultCard = () => screen.findByRole('article', { name: /Najczystsze okno/ })

describe('Charging window screen', () => {
  it('choosing 3 h requests hours=3 and shows that result', async () => {
    const { user } = renderApp('/charging-window?hours=1')
    expect(await resultCard()).toHaveTextContent('Najczystsze okno: 1 h')

    await user.click(screen.getByRole('button', { name: '3 godziny' }))

    await waitFor(() => expect(screen.getByRole('article', { name: /Najczystsze okno/ })).toHaveTextContent('Najczystsze okno: 3 h'))
    expect(requestsTo('/api/charging-window').at(-1)?.searchParams.get('hours')).toBe('3')
    expect(screen.getByRole('button', { name: '3 godziny' })).toHaveAttribute('aria-pressed', 'true')

    const card = await resultCard()
    // Tomorrow 02:00 → 05:00 UK time, on one day.
    expect(within(card).getByText('02:00')).toBeInTheDocument()
    expect(within(card).getByText('05:00')).toBeInTheDocument()
    expect(card).toHaveTextContent('niedziela, 6 grudnia')
    expect(card).toHaveTextContent('79,5%')
  })

  it('shows both dates for a window that crosses midnight', async () => {
    server.use(
      http.get(apiUrl('/api/charging-window'), () => HttpResponse.json(chargingWindow(4, '2026-12-06T22:30:00Z'))),
    )
    renderApp('/charging-window?hours=4')

    const card = await resultCard()
    expect(card).toHaveTextContent('niedziela, 6 grudnia – poniedziałek, 7 grudnia')
    expect(within(card).getByText('6 gru, 22:30')).toBeInTheDocument()
    expect(within(card).getByText('7 gru, 02:30')).toBeInTheDocument()
  })

  it('links "book this slot" to the booking screen with start and hours', async () => {
    renderApp('/charging-window?hours=2')
    const card = await resultCard()

    const href = within(card).getByRole('link', { name: 'Zarezerwuj ten termin' }).getAttribute('href') ?? ''
    const params = new URL(href, 'http://app.test').searchParams
    expect(params.get('start')).toBe('2026-12-06T02:00:00.000Z')
    expect(params.get('hours')).toBe('2')
    expect(params.has('charger')).toBe(false)
  })

  it('with a charger chosen, sends chargerId and books on that charger', async () => {
    const { user } = renderApp('/charging-window?hours=2')
    await resultCard()

    const picker = screen.getByRole('combobox', { name: 'Ładowarka' })
    await waitFor(() => expect(picker).toBeEnabled())
    await user.selectOptions(picker, 'Charger A2 · London')

    await waitFor(() => expect(requestsTo('/api/charging-window').at(-1)?.searchParams.get('chargerId')).toBe('2'))
    const card = await screen.findByText('Wolny termin na: Charger A2')
    const link = within(card.closest('article')!).getByRole('link', { name: 'Zarezerwuj ten termin' })
    const params = new URL(link.getAttribute('href') ?? '', 'http://app.test').searchParams
    expect(params.get('charger')).toBe('2')
    expect(params.get('start')).toBe('2026-12-06T13:00:00.000Z')
  })
})
