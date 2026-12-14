import type { DayAvailability, ReservationLock } from '../../../types/availability.ts';
import type { IsoDate } from '../../../types/common.ts';
import type { Item } from '../../../types/item.ts';
import type { Loan, LoanConflict, LoanStatus } from '../../../types/loan.ts';
import { isWithinRange, rangesOverlap } from '../../../utils/date.ts';
import { findUser } from './access.ts';
import { state } from './serverState.ts';

/* Shared queries about when an item is free – used by reservations, approvals and handovers. */

/** Loan states that occupy the item's calendar. */
const CALENDAR_BLOCKING_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED', 'ACTIVE', 'DISPUTE', 'OVERDUE'];
/** Loan states that are compared against a request during approval. */
const APPROVAL_RELEVANT_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED', 'ACTIVE'];
/** Loan states in which the borrower physically holds the item. */
export const RUNNING_STATUSES: readonly LoanStatus[] = ['ACTIVE', 'OVERDUE'];

/** Drops expired locks (lazy TTL expiry) and returns the valid ones. */
export function activeLocks(): ReservationLock[] {
  const now = Date.now();
  state.db.locks = state.db.locks.filter((lock) => Date.parse(lock.expiresAt) > now);
  return state.db.locks;
}

/**
 * Loan whose borrower physically holds the item, if any. A running loan always started with a
 * confirmed handover, which may happen before its first day (e.g. on the eve of a trip).
 */
export function runningLoan(item: Item, exceptLoanId?: string): Loan | undefined {
  return state.db.loans.find(
    (loan) => loan.id !== exceptLoanId && loan.itemId === item.id && RUNNING_STATUSES.includes(loan.status),
  );
}

export function dayAvailability(item: Item, date: IsoDate, userId: string, today: IsoDate): DayAvailability {
  if (date < today) return 'past';
  if (item.ownerBlocks.some((block) => isWithinRange(date, block))) return 'ownerBlocked';

  const loan = state.db.loans.find(
    (candidate) =>
      candidate.itemId === item.id &&
      CALENDAR_BLOCKING_STATUSES.includes(candidate.status) &&
      isWithinRange(date, candidate),
  );
  if (loan) return loan.borrowerId === userId ? 'reservedByMe' : 'booked';

  const foreignLock = activeLocks().some(
    (lock) => lock.itemId === item.id && lock.userId !== userId && isWithinRange(date, lock),
  );
  return foreignLock ? 'temporarilyLocked' : 'free';
}

export function findConflicts(loan: Loan, item: Item): LoanConflict[] {
  const ownerConflicts: LoanConflict[] = item.ownerBlocks
    .filter((block) => rangesOverlap(loan, block))
    .map((block) => ({ ...block, kind: 'OWNER_BLOCK', isBlocking: true, borrowerName: null }));

  const loanConflicts: LoanConflict[] = state.db.loans
    .filter(
      (other) =>
        other.id !== loan.id &&
        other.itemId === loan.itemId &&
        APPROVAL_RELEVANT_STATUSES.includes(other.status) &&
        rangesOverlap(loan, other),
    )
    .map((other) => {
      const isPending = other.status === 'PENDING';
      return {
        from: other.from,
        to: other.to,
        kind: isPending ? 'PENDING_LOAN' : 'APPROVED_LOAN',
        isBlocking: !isPending,
        borrowerName: findUser(other.borrowerId).fullName,
      };
    });

  return [...ownerConflicts, ...loanConflicts];
}
