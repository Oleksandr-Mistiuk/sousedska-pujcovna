import type { ItemAvailability, ReservationLock } from '../../../types/availability.ts';
import type { DateRange } from '../../../types/common.ts';
import type { CreateLoanRequestInput, Loan } from '../../../types/loan.ts';
import { countDays, eachDayOfRange, todayIso } from '../../../utils/date.ts';
import { LOCK_TTL_MS } from '../../../utils/reservationPolicy.ts';
import { ApiError } from '../../apiError.ts';
import { findVisibleItem, requireResident } from './access.ts';
import { findCatalogItem, isListed } from './offers.ts';
import { activeLocks, dayAvailability } from './availability.ts';
import { newMessageMeta, recordSystemEvent, storeMessage } from './conversationLog.ts';
import { conflict, forbidden } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* UC2 – availability calendar, TTL locks and loan requests. */

function lockExpired(): ApiError {
  return new ApiError(410, 'LOCK_EXPIRED', 'Lock has expired');
}

export const reservationApi = {
  getAvailability(itemId: string, range: DateRange): ItemAvailability {
    const item = findCatalogItem(itemId);
    const today = todayIso();
    const days: ItemAvailability['days'] = {};
    for (const date of eachDayOfRange(range)) {
      days[date] = dayAvailability(item, date, state.currentUserId, today);
    }
    return { itemId, days };
  },

  /**
   * Atomically checks the range and creates a lock.
   * A user holds at most one lock per item; a new lock replaces the previous one.
   */
  acquireLock(itemId: string, range: DateRange): ReservationLock {
    const resident = requireResident();
    const item = findCatalogItem(itemId);
    if (item.ownerId === resident.id) throw forbidden('Owners cannot reserve their own item');
    if (!isListed(item)) throw conflict('ITEM_UNAVAILABLE', 'Item is not available');
    if (range.from > range.to) throw new ApiError(400, 'DATES_UNAVAILABLE', 'Invalid range');
    if (countDays(range) > item.maxLoanDays) {
      throw new ApiError(422, 'MAX_DURATION_EXCEEDED', 'Range exceeds the maximum loan length');
    }

    state.db.locks = activeLocks().filter((lock) => !(lock.itemId === itemId && lock.userId === resident.id));

    const today = todayIso();
    const states = eachDayOfRange(range).map((date) => dayAvailability(item, date, resident.id, today));
    if (states.includes('temporarilyLocked')) {
      throw conflict('DATES_TEMPORARILY_LOCKED', 'Range is locked by another user');
    }
    if (states.some((dayState) => dayState !== 'free')) {
      throw conflict('DATES_UNAVAILABLE', 'Range is not available');
    }

    const lock: ReservationLock = {
      id: nextId('lock'),
      itemId,
      userId: resident.id,
      from: range.from,
      to: range.to,
      expiresAt: new Date(Date.now() + LOCK_TTL_MS).toISOString(),
    };
    state.db.locks.push(lock);
    return lock;
  },

  /** Idempotent: releasing an unknown or expired lock is not an error. */
  releaseLock(lockId: string): void {
    state.db.locks = activeLocks().filter((lock) => !(lock.id === lockId && lock.userId === state.currentUserId));
  },

  /** Development helper that makes a lock expire immediately (demonstrates the TTL). */
  expireLock(lockId: string): ReservationLock {
    const lock = activeLocks().find(
      (candidate) => candidate.id === lockId && candidate.userId === state.currentUserId,
    );
    if (!lock) throw new ApiError(410, 'LOCK_EXPIRED', 'Lock has already expired');
    lock.expiresAt = nowIso();
    return lock;
  },

  /** Converts a valid lock into a pending loan request and opens its conversation. */
  createLoanRequest(input: CreateLoanRequestInput): Loan {
    const resident = requireResident();
    const lock = activeLocks().find((candidate) => candidate.id === input.lockId);
    if (!lock) throw lockExpired();
    if (lock.userId !== resident.id) throw forbidden('Lock belongs to another user');

    const item = findVisibleItem(lock.itemId);
    // The owner may have paused the offer (or an administrator hidden it) while the neighbour held the lock.
    if (!isListed(item)) {
      state.db.locks = state.db.locks.filter((candidate) => candidate.id !== lock.id);
      throw conflict('ITEM_UNAVAILABLE', 'Item is no longer offered');
    }
    const note = input.note.trim();
    const loan: Loan = {
      id: nextId('loan'),
      itemId: item.id,
      borrowerId: resident.id,
      status: 'PENDING',
      from: lock.from,
      to: lock.to,
      totalFee: item.dailyFee * countDays(lock),
      deposit: item.deposit,
      depositStatus: item.deposit > 0 ? 'AWAITING' : 'NOT_REQUIRED',
      note,
      createdAt: nowIso(),
      decidedAt: null,
      handedOverAt: null,
          returnedAt: null,
          extension: null,
      version: 1,
    };
    state.db.loans.push(loan);
    state.db.locks = state.db.locks.filter((candidate) => candidate.id !== lock.id);

    recordSystemEvent(loan.id, { type: 'REQUEST_SENT', from: loan.from, to: loan.to });
    if (note) storeMessage({ kind: 'TEXT', ...newMessageMeta(loan.id), authorId: resident.id, text: note });
    return loan;
  },
};
