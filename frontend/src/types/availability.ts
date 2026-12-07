import type { IsoDate, IsoDateTime } from './common.ts';

/** Availability of one calendar day from the point of view of the current user. */
export type DayAvailability =
  | 'past'
  | 'ownerBlocked'
  | 'reservedByMe'
  | 'booked'
  | 'temporarilyLocked'
  | 'free';

export interface ItemAvailability {
  itemId: string;
  days: Record<IsoDate, DayAvailability>;
}

/**
 * Short-lived exclusive hold on a date range of an item (TTL lock).
 * While the lock is valid, nobody else can select the same days.
 */
export interface ReservationLock {
  id: string;
  itemId: string;
  userId: string;
  from: IsoDate;
  to: IsoDate;
  expiresAt: IsoDateTime;
}
