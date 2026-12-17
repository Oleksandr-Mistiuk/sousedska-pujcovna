import type { DayAvailability, ItemAvailability } from '../types/availability.ts';
import type { DateRange, IsoDate } from '../types/common.ts';
import { eachDayOfRange } from './date.ts';

/** Range picked in an availability calendar, one click per end. */
export interface DateSelection {
  from: IsoDate;
  /** `null` while the user still has to pick the last day. */
  to: IsoDate | null;
}

/** What a click on a day of the calendar means for the selection. */
export type RangeStep =
  /** The day itself cannot be picked; the selection stays. */
  | { kind: 'unavailable'; state: Exclude<DayAvailability, 'free' | 'past'> }
  /** The first day was picked (or the user started over). */
  | { kind: 'started'; selection: DateSelection }
  /** The range would include an occupied day; the clicked day becomes a new start. */
  | { kind: 'interrupted'; blockedDay: IsoDate; selection: DateSelection }
  | { kind: 'completed'; range: DateRange };

/**
 * Range selection shared by the reservation (UC2) and the owner's blocking calendar (UC12):
 * the first click starts the range, the second ends it; a range must consist of free days only.
 * Returns `null` for a day that cannot be clicked at all (past or outside the loaded window).
 */
export function pickRangeDay(
  selection: DateSelection | null,
  date: IsoDate,
  days: ItemAvailability['days'],
): RangeStep | null {
  const state = days[date];
  if (state === undefined || state === 'past') return null;
  if (state !== 'free') return { kind: 'unavailable', state };

  if (selection?.to !== null || date < selection.from) return { kind: 'started', selection: { from: date, to: null } };

  const range = { from: selection.from, to: date };
  const blockedDay = eachDayOfRange(range).find((day) => days[day] !== 'free');
  if (blockedDay) return { kind: 'interrupted', blockedDay, selection: { from: date, to: null } };
  return { kind: 'completed', range };
}
