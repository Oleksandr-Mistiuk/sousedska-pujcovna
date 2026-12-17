import type { IsoDate } from '../types/common.ts';
import type { Loan } from '../types/loan.ts';
import type { TimeOfDay } from '../types/message.ts';
import { addDays } from './date.ts';

/**
 * Handover rules shared by the UI (instant feedback) and the (mock) server (enforcement).
 * The house rules forbid handovers during the night quiet hours.
 */
export const QUIET_HOURS_START: TimeOfDay = '22:00';
export const QUIET_HOURS_END: TimeOfDay = '07:00';

/** Default time offered in a new handover proposal. */
export const DEFAULT_HANDOVER_TIME: TimeOfDay = '18:30';

export const MAX_HANDOVER_PLACE_LENGTH = 120;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTimeOfDay(time: string): boolean {
  return TIME_PATTERN.test(time);
}

/** `true` when the time falls into the night quiet hours (22:00–7:00). */
export function isWithinQuietHours(time: TimeOfDay): boolean {
  return time >= QUIET_HOURS_START || time < QUIET_HOURS_END;
}

/**
 * Day pre-filled in a new proposal: the eve of the loan for an upcoming loan,
 * the return day for a running one, otherwise tomorrow.
 */
export function suggestHandoverDate(loan: Pick<Loan, 'status' | 'from' | 'to'>, today: IsoDate): IsoDate {
  if (loan.status === 'ACTIVE') return loan.to;
  const eve = addDays(loan.from, -1);
  return eve > today ? eve : addDays(today, 1);
}
