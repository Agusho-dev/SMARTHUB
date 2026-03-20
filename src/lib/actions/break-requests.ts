/**
 * Re-export from barber vertical.
 * Original implementation moved to @/verticals/barber/actions/break-requests.ts
 */
export {
  requestBreak,
  approveBreak,
  rejectBreak,
  cancelBreakRequest,
  completeBreakRequest,
  getPendingBreakRequests,
  getBarberActiveBreakRequest,
} from '@/verticals/barber/actions/break-requests'
