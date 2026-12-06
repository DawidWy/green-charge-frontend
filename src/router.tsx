import { createBrowserRouter } from 'react-router'

import { AppLayout } from './components/layout/AppLayout'
import { routes } from './components/layout/navItems'
import { ChargersPage } from './pages/ChargersPage'
import { ChargingWindowPage } from './pages/ChargingWindowPage'
import { EnergyMixPage } from './pages/EnergyMixPage'
import { MyReservationsPage } from './pages/MyReservationsPage'
import { NotFoundPage } from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: routes.energyMix, element: <EnergyMixPage /> },
      { path: routes.chargingWindow, element: <ChargingWindowPage /> },
      { path: routes.chargers, element: <ChargersPage /> },
      { path: routes.reservations, element: <MyReservationsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
