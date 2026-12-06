import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeEach, vi } from 'vitest'

import { resetDb } from './db'
import { TEST_NOW } from './fixtures'
import { server } from './server'

// Started on import, not in beforeAll: the API client keeps a reference to `fetch` when its module loads,
// which happens before any hook runs, so the patched fetch must already be in place.
server.listen({ onUnhandledFrame: 'error' })

// --- Browser APIs that jsdom does not implement ---

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver

window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList

// Native <dialog> (used by components/Dialog): open/close without the top layer.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}

window.scrollTo ??= () => {}
Element.prototype.scrollIntoView ??= () => {}
URL.createObjectURL ??= () => 'blob:test'
URL.revokeObjectURL ??= () => {}

// --- Per-test state ---

beforeEach(() => {
  // Only Date is faked: timers stay real, so TanStack Query, user-event and findBy* work as usual.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(TEST_NOW)
})

afterEach(async () => {
  cleanup()
  server.resetHandlers()
  resetDb()
  vi.useRealTimers()
  localStorage.clear()
  // Every test starts in Polish, the default language.
  const { changeLanguage } = await import('../i18n')
  await changeLanguage('pl')
  localStorage.clear()
})

afterAll(() => server.close())
