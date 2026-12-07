import type { ItemAvailability, ReservationLock } from '../types/availability.ts';
import type { DateRange } from '../types/common.ts';
import type { CreateLoanRequestInput, Loan } from '../types/loan.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/** API: GET /api/items/:itemId/availability?from=&to= */
export function getItemAvailability(itemId: string, range: DateRange): Promise<ItemAvailability> {
  return mockRequest(() => mockServer.getAvailability(itemId, range));
}

/**
 * API: POST /api/items/:itemId/locks
 * Fails with 409 when another user holds or has booked any day of the range.
 */
export function acquireReservationLock(itemId: string, range: DateRange): Promise<ReservationLock> {
  return mockRequest(() => mockServer.acquireLock(itemId, range));
}

/** API: DELETE /api/locks/:lockId */
export function releaseReservationLock(lockId: string): Promise<void> {
  return mockRequest(() => {
    mockServer.releaseLock(lockId);
  });
}

/** Development only – shortens the lock TTL to zero to demonstrate expiry. */
export function expireReservationLock(lockId: string): Promise<ReservationLock> {
  return mockRequest(() => mockServer.expireLock(lockId));
}

/**
 * API: POST /api/loans
 * Converts a valid lock into a pending loan request; fails with 410 when the lock has expired.
 */
export function createLoanRequest(input: CreateLoanRequestInput): Promise<Loan> {
  return mockRequest(() => mockServer.createLoanRequest(input));
}
