import type { PermissionCategory } from '@/lib/permissions'

/**
 * Interface that every vertical plugin must implement.
 * Defines routes, permissions, settings, and entity labels for the vertical.
 */
export interface VerticalPlugin {
  /** Unique identifier stored in organizations.vertical */
  id: string
  /** Display name */
  name: string
  /** Brief description */
  description: string
  /** Booking model used by this vertical */
  bookingType: 'queue' | 'appointment' | 'reservation'
  /** Human-readable labels for domain entities */
  entityLabels: {
    provider: string    // "Barbero" / "Doctor" / "Chef"
    client: string      // "Cliente" / "Paciente" / "Comensal"
    service: string     // "Servicio" / "Consulta" / "Plato"
    booking: string     // "Turno" / "Cita" / "Reserva"
    branch: string      // "Sucursal" / "Consultorio" / "Local"
  }
  /** Permission categories specific to this vertical */
  permissions: Record<string, PermissionCategory>
  /** Routes registered by this vertical (for barber portal, kiosk, etc.) */
  routes: VerticalRoute[]
  /** Default settings to seed when a new org picks this vertical */
  defaultSettings?: Record<string, unknown>
}

export interface VerticalRoute {
  /** URL path segment (e.g. "barbero/cola") */
  path: string
  /** Display label for navigation */
  label: string
  /** Icon name from lucide-react */
  icon: string
  /** Required permission to access this route */
  requiredPermission?: string
}
