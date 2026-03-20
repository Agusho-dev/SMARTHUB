/**
 * Re-export from barber vertical.
 * Original implementation moved to @/verticals/barber/utils/barber-utils.ts
 */
export {
  buildBarberAvgMinutes,
  getBarberStats,
  formatWaitTime,
  statusConfig,
  getLoadColor,
  isBarberBlockedByShiftEnd,
  assignDynamicBarbers,
} from '@/verticals/barber/utils/barber-utils'

export type {
  BarberStats,
  BarberStatus,
  DynamicQueueEntry,
} from '@/verticals/barber/utils/barber-utils'
