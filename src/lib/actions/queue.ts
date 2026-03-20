/**
 * Re-export from barber vertical.
 * Original implementation moved to @/verticals/barber/actions/queue.ts
 */
export {
  checkinClient,
  startService,
  completeService,
  cancelQueueEntry,
  reassignBarber,
  checkinClientByFace,
  reassignMyBarber,
} from '@/verticals/barber/actions/queue'
