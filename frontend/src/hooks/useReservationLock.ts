import { useEffect, useEffectEvent, useState } from 'react';
import {
  acquireReservationLock,
  createLoanRequest,
  expireReservationLock,
  releaseReservationLock,
} from '../services/reservationService.ts';
import type { ItemAvailability, ReservationLock } from '../types/availability.ts';
import type { IsoDate } from '../types/common.ts';
import type { Feedback } from '../types/feedback.ts';
import type { Item } from '../types/item.ts';
import type { Loan } from '../types/loan.ts';
import { countDays, eachDayOfRange } from '../utils/date.ts';
import { getErrorCode, getErrorMessage, getMessageForCode } from '../utils/errorMessages.ts';
import { reservationMessages } from '../utils/reservationMessages.ts';
import { useCountdown } from './useCountdown.ts';

export interface DateSelection {
  from: IsoDate;
  /** `null` while the user still has to pick the last day. */
  to: IsoDate | null;
}

interface UseReservationLockOptions {
  item: Item;
  days: ItemAvailability['days'] | undefined;
  /** Called whenever the server-side availability may have changed. */
  onAvailabilityChange: () => void;
}

const LOCK_EXPIRED_FEEDBACK: Feedback = { tone: 'warning', message: getMessageForCode('LOCK_EXPIRED') };

/**
 * Client side of the reservation flow (UC2):
 * select a range → acquire a TTL lock → submit a loan request before the lock expires.
 * A held lock is released when the user cancels, picks a new range or leaves the page.
 */
export function useReservationLock({ item, days, onAvailabilityChange }: UseReservationLockOptions) {
  const [selection, setSelection] = useState<DateSelection | null>(null);
  const [lock, setLock] = useState<ReservationLock | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [submittedLoan, setSubmittedLoan] = useState<Loan | null>(null);

  const handleLockExpired = () => {
    setLock(null);
    setSelection(null);
    setFeedback(LOCK_EXPIRED_FEEDBACK);
    onAvailabilityChange();
  };

  const remainingMs = useCountdown(lock?.expiresAt ?? null, handleLockExpired);

  const releaseHeldLock = useEffectEvent(() => {
    if (lock) void releaseReservationLock(lock.id);
  });
  useEffect(
    () => () => {
      releaseHeldLock();
    },
    [],
  );

  const dropLock = () => {
    if (!lock) return;
    setLock(null);
    void releaseReservationLock(lock.id);
  };

  const lockRange = async (range: { from: IsoDate; to: IsoDate }) => {
    setIsPending(true);
    try {
      const newLock = await acquireReservationLock(item.id, range);
      setSelection(range);
      setLock(newLock);
    } catch (error: unknown) {
      // Somebody else was faster – show why and refresh the calendar.
      const tone = getErrorCode(error) === 'DATES_TEMPORARILY_LOCKED' ? 'warning' : 'danger';
      setFeedback({ tone, message: getErrorMessage(error) });
      setSelection(null);
      onAvailabilityChange();
    } finally {
      setIsPending(false);
    }
  };

  const selectDay = (date: IsoDate) => {
    const state = days?.[date];
    if (!state || state === 'past' || isPending) return;
    setFeedback(null);

    if (state !== 'free') {
      setFeedback(reservationMessages.dayUnavailable(state));
      return;
    }

    if (selection?.to !== null || date < selection.from) {
      dropLock();
      setSelection({ from: date, to: null });
      return;
    }

    const range = { from: selection.from, to: date };
    const blockedDay = eachDayOfRange(range).find((day) => days[day] !== 'free');
    if (blockedDay) {
      setFeedback(reservationMessages.rangeContainsUnavailableDay(blockedDay));
      setSelection({ from: date, to: null });
      return;
    }

    const selectedDays = countDays(range);
    if (selectedDays > item.maxLoanDays) {
      setFeedback(reservationMessages.rangeTooLong(item.maxLoanDays, selectedDays));
      return;
    }

    void lockRange(range);
  };

  const cancel = () => {
    dropLock();
    setSelection(null);
    setFeedback(reservationMessages.selectionCancelled);
  };

  const submit = async (note: string): Promise<Loan | null> => {
    if (!lock) return null;
    setIsPending(true);
    try {
      const loan = await createLoanRequest({ lockId: lock.id, note });
      setLock(null);
      setSelection(null);
      setFeedback(null);
      setSubmittedLoan(loan);
      onAvailabilityChange();
      return loan;
    } catch (error: unknown) {
      if (getErrorCode(error) === 'LOCK_EXPIRED') handleLockExpired();
      else setFeedback({ tone: 'danger', message: getErrorMessage(error) });
      return null;
    } finally {
      setIsPending(false);
    }
  };

  /** Development helper: lets the server expire the lock now to demonstrate the TTL. */
  const simulateExpiry = async () => {
    if (!lock) return;
    setLock(await expireReservationLock(lock.id));
  };

  return {
    selection,
    lock,
    remainingMs,
    feedback,
    isPending,
    submittedLoan,
    selectDay,
    cancel,
    submit,
    simulateExpiry,
    startNewReservation: () => {
      setSubmittedLoan(null);
    },
  };
}

export type ReservationController = ReturnType<typeof useReservationLock>;
