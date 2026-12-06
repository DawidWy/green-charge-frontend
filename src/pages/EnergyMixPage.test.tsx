import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { apiUrl } from '../test/api'
import { problem } from '../test/handlers'
import { renderApp } from '../test/render'
import { server } from '../test/server'

describe('Energy mix screen', () => {
  it('shows three days and the cleanest-day badge only on the cleanest one', async () => {
    renderApp('/')

    const cards = await screen.findAllByRole('article')
    expect(cards).toHaveLength(3)

    const [today, tomorrow, dayAfter] = cards
    expect(within(today).getByRole('heading')).toHaveTextContent('Dziś')
    expect(within(tomorrow).getByRole('heading')).toHaveTextContent('Jutro')
    expect(within(dayAfter).getByRole('heading')).toHaveTextContent('Pojutrze')

    expect(screen.getAllByText('Najczystszy dzień')).toHaveLength(1)
    expect(within(tomorrow).getByText('Najczystszy dzień')).toBeInTheDocument()
    expect(within(tomorrow).getByText('68,9%')).toBeInTheDocument()
  })

  it('marks the third day with isComplete = false as partial data, with the forecast end', async () => {
    renderApp('/')

    const cards = await screen.findAllByRole('article')
    const dayAfter = cards[2]

    expect(within(dayAfter).getByText('Dane niepełne')).toBeInTheDocument()
    // The intervals load separately; then the note says how far the forecast reaches.
    expect(await within(dayAfter).findByText(/17:00/)).toHaveTextContent(/34 z 48/)

    expect(within(cards[0]).queryByText('Dane niepełne')).not.toBeInTheDocument()
    expect(within(cards[1]).queryByText('Dane niepełne')).not.toBeInTheDocument()
  })

  it('shows the translated error and retries', async () => {
    server.use(http.get(apiUrl('/api/energy-mix'), () => problem(503, 'CARBON_API_UNAVAILABLE', 'Service Unavailable'), { once: true }))
    const { user } = renderApp('/')

    expect(await screen.findByText('Nie udało się pobrać danych')).toBeInTheDocument()
    expect(screen.getByText('Serwis prognoz miksu energii jest chwilowo niedostępny.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))

    expect(await screen.findAllByRole('article')).toHaveLength(3)
  })
})
