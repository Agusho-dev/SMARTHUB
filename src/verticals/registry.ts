import type { VerticalPlugin } from '@/verticals/types'
import { barberPlugin } from '@/verticals/barber/plugin'

/**
 * Registry of all available vertical plugins.
 * When adding a new vertical (clinic, restaurant, etc.), register it here.
 */
const verticals = new Map<string, VerticalPlugin>()

verticals.set(barberPlugin.id, barberPlugin)

export function getVerticalPlugin(verticalId: string): VerticalPlugin | undefined {
  return verticals.get(verticalId)
}

export function getAllVerticals(): VerticalPlugin[] {
  return Array.from(verticals.values())
}

export function getVerticalEntityLabels(verticalId: string) {
  return getVerticalPlugin(verticalId)?.entityLabels ?? {
    provider: 'Proveedor',
    client: 'Cliente',
    service: 'Servicio',
    booking: 'Reserva',
    branch: 'Sucursal',
  }
}

export function getVerticalPermissions(verticalId: string) {
  return getVerticalPlugin(verticalId)?.permissions ?? {}
}
