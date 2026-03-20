import type { VerticalPlugin } from '@/verticals/types'

export const barberPlugin: VerticalPlugin = {
  id: 'barber',
  name: 'Barber.OS',
  description: 'Gestión integral de barberías con cola dinámica, comisiones y kiosko de check-in',
  bookingType: 'queue',
  entityLabels: {
    provider: 'Barbero',
    client: 'Cliente',
    service: 'Servicio',
    booking: 'Turno',
    branch: 'Sucursal',
  },
  permissions: {
    queue: {
      label: 'Cola',
      permissions: {
        'queue.view': 'Ver cola',
        'queue.manage': 'Gestionar cola (iniciar, completar)',
        'queue.reassign': 'Reasignar clientes entre barberos',
        'queue.hide_self': 'Ocultarse del check-in de clientes',
      },
    },
    breaks: {
      label: 'Descansos',
      permissions: {
        'breaks.view': 'Ver descansos',
        'breaks.grant': 'Otorgar descansos',
        'breaks.configure': 'Configurar tipos de descanso',
      },
    },
    discipline: {
      label: 'Disciplina',
      permissions: {
        'discipline.view': 'Ver disciplina',
        'discipline.manage': 'Gestionar reglas disciplinarias',
        'discipline.record': 'Registrar eventos disciplinarios',
      },
    },
    incentives: {
      label: 'Incentivos',
      permissions: {
        'incentives.view': 'Ver incentivos',
        'incentives.manage': 'Gestionar reglas de incentivos',
        'incentives.achieve': 'Registrar logros',
      },
    },
  },
  routes: [
    { path: 'barbero/cola', label: 'Cola', icon: 'ListOrdered', requiredPermission: 'queue.view' },
    { path: 'barbero/facturacion', label: 'Facturación', icon: 'DollarSign' },
    { path: 'barbero/rendimiento', label: 'Rendimiento', icon: 'BarChart3' },
    { path: 'barbero/metas', label: 'Metas', icon: 'Trophy' },
    { path: 'barbero/asistencia', label: 'Asistencia', icon: 'CalendarDays' },
    { path: 'barbero/historial', label: 'Historial', icon: 'Clock' },
  ],
  defaultSettings: {
    shift_end_margin_minutes: 35,
    dynamic_assignment: true,
    face_recognition_enabled: false,
  },
}
