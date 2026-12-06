import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { getClientId } from '../api/clientId'
import { addReservation, db, requestsTo } from '../test/db'
import { OTHER_CLIENT_ID } from '../test/fixtures'
import { renderApp } from '../test/render'

describe('Chargers and booking screen', () => {
  it('on 409 shows the taken time and books from the next free start', async () => {
    addReservation({ clientId: OTHER_CLIENT_ID, chargerId: 1, start: '2026-12-06T03:00:00Z', hours: 2 })
    const { user } = renderApp('/chargers?charger=1&start=2026-12-06T03:00:00Z&hours=2')

    const form = await screen.findByRole('region', { name: 'Rezerwacja: Charger A1' })
    await user.click(within(form).getByRole('button', { name: 'Zarezerwuj' }))

    const alert = await within(form).findByRole('alert')
    expect(alert).toHaveTextContent('Ta ładowarka jest zajęta 03:00–05:00.')

    await user.click(within(alert).getByRole('button', { name: 'Zarezerwuj od 05:00' }))

    expect(await screen.findByText('Zarezerwowano Charger A1')).toBeInTheDocument()
    await waitFor(() => expect(within(form).queryByRole('alert')).not.toBeInTheDocument())

    const mine = db.reservations.filter((r) => r.clientId === getClientId())
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ chargerId: 1, start: '2026-12-06T05:00:00.000Z', durationHours: 2 })
    expect(requestsTo('/api/reservations')).toHaveLength(2)
  })

  it('prefills the form from the charging-window link', async () => {
    renderApp('/chargers?charger=2&start=2026-12-06T13:00:00Z&hours=3')

    const form = await screen.findByRole('region', { name: 'Rezerwacja: Charger A2' })
    expect(within(form).getByLabelText('Data')).toHaveValue('2026-12-06')
    expect(within(form).getByLabelText('Początek')).toHaveValue('13:00')
    expect(within(form).getByRole('button', { name: '3 godziny' })).toHaveAttribute('aria-pressed', 'true')
  })
})
