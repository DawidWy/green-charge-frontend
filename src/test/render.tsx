import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'

import '../i18n'
import { Toaster } from '../components/Toaster'
import { appRoutes } from '../routes'
import { ThemeProvider } from '../theme/ThemeProvider'

/** Renders the whole app (layout, routing, query client, toasts) at `path`, as in the browser. */
export function renderApp(path = '/') {
  // A fresh cache per test; no retries, so error states show at once.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  const user = userEvent.setup()

  const view = render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>,
  )

  return { ...view, user, router, queryClient }
}
