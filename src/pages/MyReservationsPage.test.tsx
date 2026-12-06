import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { getClientId } from '../api/clientId'
import { addReservation, db } from '../test/db'
import { renderApp } from '../test/render'

const listItems = () => within(within(screen.getByRole('tabpanel')).getByRole('list')).getAllByRole('listitem')

describe('My reservations screen', () => {
  it('cancelling removes the reservation from upcoming and lists it as cancelled', async () => {
    const keep = addReservation({ clientId: getClientId(), chargerId: 1, chargerName: 'Charger A1', start: '2026-12-06T02:00:00Z', hours: 2 })
    const drop = addReservation({ clientId: getClientId(), chargerId: 2, chargerName: 'Charger A2', start: '2026-12-06T14:00:00Z', hours: 2 })
    const { user } = renderApp('/reservations')

    await screen.findByText('Charger A2')
    expect(listItems()).toHaveLength(2)

    const item = screen.getByText('Charger A2').closest('li')!
    await user.click(within(item).getByRole('button', { name: 'Anuluj' }))

    const dialog = screen.getByRole('dialog', { name: 'Anulować rezerwację?' })
    expect(dialog).toHaveTextContent('Charger A2')
    await user.click(within(dialog).getByRole('button', { name: 'Tak, anuluj' }))

    await waitFor(() => expect(screen.queryByText('Charger A2')).not.toBeInTheDocument())
    expect(listItems()).toHaveLength(1)
    expect(screen.getByText('Charger A1')).toBeInTheDocument()
    expect(await screen.findByText('Anulowano rezerwację: Charger A2')).toBeInTheDocument()
    expect(db.reservations.find((r) => r.id === drop.id)?.status).toBe('Cancelled')
    expect(db.reservations.find((r) => r.id === keep.id)?.status).toBe('Active')

    await user.click(screen.getByRole('tab', { name: /Anulowane/ }))
    expect(await screen.findByText('Charger A2')).toBeInTheDocument()
    expect(screen.getByText('Anulowana')).toBeInTheDocument()
  })

  it('keeping the reservation in the dialog cancels nothing', async () => {
    addReservation({ clientId: getClientId(), chargerId: 1, chargerName: 'Charger A1', start: '2026-12-06T02:00:00Z', hours: 2 })
    const { user } = renderApp('/reservations')

    await user.click(await screen.findByRole('button', { name: 'Anuluj' }))
    await user.click(screen.getByRole('button', { name: 'Nie, zostaw' }))

    expect(screen.getByText('Charger A1')).toBeInTheDocument()
    expect(db.reservations[0].status).toBe('Active')
  })

  it('shows a green score next to every reservation', async () => {
    addReservation({ clientId: getClientId(), chargerId: 1, chargerName: 'Charger A1', start: '2026-12-06T02:00:00Z', hours: 2 })
    addReservation({ clientId: getClientId(), chargerId: 2, chargerName: 'Charger A2', start: '2026-12-06T14:00:00Z', hours: 2 })
    // After the forecast ends (day after tomorrow 17:00).
    addReservation({ clientId: getClientId(), chargerId: 3, chargerName: 'Charger B1', start: '2026-12-07T20:00:00Z', hours: 1 })
    renderApp('/reservations')

    const night = (await screen.findByText('Charger A1')).closest('li')!
    await within(night).findByText(/Zielony wynik/)
    expect(night).toHaveTextContent('Zielony wynik: 73,6% · bardzo czysto')

    const afternoon = screen.getByText('Charger A2').closest('li')!
    expect(afternoon).toHaveTextContent('Zielony wynik: 36,4% · mało czystej energii')

    const beyond = screen.getByText('Charger B1').closest('li')!
    expect(beyond).toHaveTextContent('Zielony wynik: brak prognozy dla tego terminu')
  })

  it('shows the empty state with a link to booking', async () => {
    renderApp('/reservations')

    expect(await screen.findByText('Nie masz nadchodzących rezerwacji.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zarezerwuj ładowarkę' })).toHaveAttribute('href', '/chargers')
  })
})
