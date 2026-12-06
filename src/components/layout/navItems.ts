import type { ComponentType, SVGProps } from 'react'

import { CalendarIcon, ChartIcon, ClockIcon, PlugIcon } from '../icons'

export interface NavItem {
  to: string
  labelKey: 'nav.energyMix' | 'nav.chargingWindow' | 'nav.chargers' | 'nav.reservations'
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

export const routes = {
  energyMix: '/',
  chargingWindow: '/charging-window',
  chargers: '/chargers',
  reservations: '/reservations',
} as const

export const navItems: NavItem[] = [
  { to: routes.energyMix, labelKey: 'nav.energyMix', icon: ChartIcon },
  { to: routes.chargingWindow, labelKey: 'nav.chargingWindow', icon: ClockIcon },
  { to: routes.chargers, labelKey: 'nav.chargers', icon: PlugIcon },
  { to: routes.reservations, labelKey: 'nav.reservations', icon: CalendarIcon },
]
