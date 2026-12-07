import { useCallback } from 'react';
import { getCatalogItem } from '../services/catalogService.ts';
import { getItemAvailability } from '../services/reservationService.ts';
import { monthOf, monthRange, shiftMonth, todayIso } from '../utils/date.ts';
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

