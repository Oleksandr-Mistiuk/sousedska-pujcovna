import type { IsoDate } from '../types/common.ts';
import { addDays } from './date.ts';

/* Rules of the blind rating after a loan (UC8), shared by the UI and the server. */

/** Days after the return during which both parties can rate each other. */
export const RATING_WINDOW_DAYS = 14;

export const MIN_STARS = 1;
export const MAX_STARS = 5;
export const MAX_REVIEW_LENGTH = 500;

/** Last day on which a loan returned on `returnedOn` can still be rated. */
export function ratingDeadline(returnedOn: IsoDate): IsoDate {
  return addDays(returnedOn, RATING_WINDOW_DAYS);
}

export function isValidStarCount(stars: number): boolean {
  return Number.isInteger(stars) && stars >= MIN_STARS && stars <= MAX_STARS;
}

/** Average rating with one decimal after adding one more review. */
export function addToAverage(average: number | null, count: number, stars: number): number {
  const total = (average ?? 0) * count + stars;
  return Math.round((total / (count + 1)) * 10) / 10;
}
