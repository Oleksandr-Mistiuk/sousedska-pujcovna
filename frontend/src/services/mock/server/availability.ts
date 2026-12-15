import type { DayAvailability, ReservationLock } from '../../../types/availability.ts';
import type { DateRange, IsoDate } from '../../../types/common.ts';
import type { Item } from '../../../types/item.ts';
import type { ExtensionBlock, ExtensionOption, Loan, LoanConflict, LoanStatus } from '../../../types/loan.ts';
import { addDays, countDays, isWithinRange, rangesOverlap } from '../../../utils/date.ts';
import { EXTENSION_LOOKAHEAD_DAYS } from '../../../utils/extensionPolicy.ts';
import { findUser } from './access.ts';
import { state } from './serverState.ts';

/* Shared queries about when an item is free – used by reservations, approvals and handovers. */

/** Loan states that occupy the item's calendar. */
const CALENDAR_BLOCKING_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED', 'ACTIVE', 'DISPUTE', 'OVERDUE'];
/** Loan states that are compared against a request during approval. */
const APPROVAL_RELEVANT_STATUSES: readonly LoanStatus[] = ['PENDING', 'APPROVED', 'ACTIVE', 'OVERDUE'];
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

/** Days a loan would occupy – its own dates or the extra days of an extension. */
interface RequestedDays extends DateRange {
  /** The loan the days belong to; it never conflicts with itself. */
  loanId: string;
}

/**
 * Overlaps of the requested days with other reservations of the item. Owner blocks and loans
 * that were already approved are blocking; pending requests and pending extensions only warn,
 * because approving either one makes the other one conflicting.
 */
export function findConflicts(requested: RequestedDays, item: Item): LoanConflict[] {
  const ownerConflicts: LoanConflict[] = item.ownerBlocks
    .filter((block) => rangesOverlap(requested, block))
    .map((block) => ({ from: block.from, to: block.to, kind: 'OWNER_BLOCK', isBlocking: true, borrowerName: null }));

  const otherLoans = state.db.loans.filter((other) => other.id !== requested.loanId && other.itemId === item.id);

  const loanConflicts: LoanConflict[] = otherLoans
    .filter((other) => APPROVAL_RELEVANT_STATUSES.includes(other.status) && rangesOverlap(requested, other))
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

  const extensionConflicts: LoanConflict[] = otherLoans.flatMap((other) => {
    const extraDays = pendingExtensionDays(other);
    if (!extraDays || !rangesOverlap(requested, extraDays)) return [];
    return [{ ...extraDays, kind: 'PENDING_EXTENSION', isBlocking: false, borrowerName: findUser(other.borrowerId).fullName }];
  });

  return [...ownerConflicts, ...loanConflicts, ...extensionConflicts];
}

/** Extra days a pending extension asks for; they do not block the calendar until approved. */
export function pendingExtensionDays(loan: Loan): DateRange | null {
  if (loan.extension?.status !== 'PENDING' || !RUNNING_STATUSES.includes(loan.status)) return null;
  return { from: addDays(loan.to, 1), to: loan.extension.to };
}

const BLOCK_BY_AVAILABILITY: Partial<Record<DayAvailability, ExtensionBlock>> = {
  ownerBlocked: 'OWNER_BLOCK',
  booked: 'BOOKED',
  reservedByMe: 'BOOKED',
  temporarilyLocked: 'TEMPORARILY_LOCKED',
};

/**
 * Candidate return dates of an extension (UC6): the days right after the current return date.
 * The loan must stay continuous, so every day behind an occupied one is unavailable too.
 */
export function extensionOptions(loan: Loan, item: Item, today: IsoDate): ExtensionOption[] {
  const options: ExtensionOption[] = [];
  let isBehindBlocked = false;
  for (let offset = 1; offset <= EXTENSION_LOOKAHEAD_DAYS; offset += 1) {
    const date = addDays(loan.to, offset);
    const totalDays = countDays({ from: loan.from, to: date });
    let blockedBy: ExtensionBlock | null;
    if (isBehindBlocked) {
      blockedBy = 'BEHIND_BLOCKED';
    } else {
      blockedBy = BLOCK_BY_AVAILABILITY[dayAvailability(item, date, loan.borrowerId, today)] ?? null;
      if (blockedBy) isBehindBlocked = true;
      else if (totalDays > item.maxLoanDays) blockedBy = 'MAX_DURATION';
    }
    options.push({ date, totalDays, totalFee: totalDays * item.dailyFee, blockedBy });
  }
  return options;
}
