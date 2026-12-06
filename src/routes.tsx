import type { RouteObject } from 'react-router'

import { AppLayout } from './components/layout/AppLayout'
import { routes } from './components/layout/navItems'
import { ChargingWindowPage } from './pages/ChargingWindowPage'
import { EnergyMixPage } from './pages/EnergyMixPage'
import { MyReservationsPage } from './pages/MyReservationsPage'
import { NotFoundPage } from './pages/NotFoundPage'

/** Route tree shared by the browser router and the tests (memory router). */
export const appRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { path: routes.energyMix, element: <EnergyMixPage /> },
      { path: routes.chargingWindow, element: <ChargingWindowPage /> },
      {
        path: routes.chargers,
        // FullCalendar is large: load the booking screen only when it is opened.
        lazy: () => import('./pages/ChargersPage').then((m) => ({ Component: m.ChargersPage })),
      },
      { path: routes.reservations, element: <MyReservationsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
