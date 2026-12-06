import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../../test/render'

describe('Language switcher', () => {
  it('switches the whole interface to English and back, and remembers the choice', async () => {
    const { user } = renderApp('/')
    const [nav] = screen.getAllByRole('navigation', { name: 'Nawigacja główna' })
    expect(nav).toHaveTextContent('Miks energii')
    expect(await screen.findByText('Najczystszy dzień')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'EN' }))

    expect((await screen.findAllByRole('navigation', { name: 'Main navigation' }))[0]).toHaveTextContent('Energy mix')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Energy mix')
    expect(screen.getByText('Cleanest day')).toBeInTheDocument()
    // Formatting follows the language too: decimal point instead of comma.
    expect(within(screen.getAllByRole('article')[1]).getByText('68.9%')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('gc-language')).toBe('en')

    await user.click(screen.getByRole('button', { name: 'PL' }))
    expect(await screen.findByText('Najczystszy dzień')).toBeInTheDocument()
    expect(within(screen.getAllByRole('article')[1]).getByText('68,9%')).toBeInTheDocument()
  })
})
