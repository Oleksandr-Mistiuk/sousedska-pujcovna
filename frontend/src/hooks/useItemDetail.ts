import { useCallback, useState } from 'react';
import { getCatalogItem } from '../services/catalogService.ts';
import { getItemAvailability } from '../services/reservationService.ts';
import { compareMonths, monthOf, monthRange, shiftMonth, todayIso } from '../utils/date.ts';
import { useAsyncData } from './useAsyncData.ts';

/** Number of months (including the current one) a neighbour can book ahead. */
export const BOOKING_WINDOW_MONTHS = 4;

/** Whole booking window, so a selection can span several calendar months. */
export function bookingWindow() {
  const firstMonth = monthOf(todayIso());
  const lastMonth = shiftMonth(firstMonth, BOOKING_WINDOW_MONTHS - 1);
  return { firstMonth, lastMonth, range: { from: monthRange(firstMonth).from, to: monthRange(lastMonth).to } };
}

export function useItemDetail(itemId: string) {
  const load = useCallback(() => getCatalogItem(itemId), [itemId]);
  return useAsyncData(load);
}

export function useItemAvailability(itemId: string) {
  const load = useCallback(() => getItemAvailability(itemId, bookingWindow().range), [itemId]);
  return useAsyncData(load);
}

/** Month shown by an availability calendar, limited to the booking window. */
export function useBookingMonth() {
  const [{ firstMonth, lastMonth }] = useState(bookingWindow);
  const [month, setMonth] = useState(firstMonth);
  return {
    month,
    canGoToPreviousMonth: compareMonths(month, firstMonth) > 0,
    canGoToNextMonth: compareMonths(month, lastMonth) < 0,
    shiftMonth: (delta: number) => {
      setMonth((current) => shiftMonth(current, delta));
    },
  };
}
