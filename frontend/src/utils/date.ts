import type { DateRange, IsoDate } from '../types/common.ts';

const MS_PER_DAY = 86_400_000;
const NBSP = ' ';

const MONTH_NAMES = [
  'leden', 'únor', 'březen', 'duben', 'květen', 'červen',
  'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec',
] as const;

export const WEEKDAY_SHORT_NAMES = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'] as const;

/** Parses an ISO date at noon to avoid DST edge cases. */
function parseIsoDate(date: IsoDate): Date {
  return new Date(`${date}T12:00:00`);
}

export function toIsoDate(date: Date): IsoDate {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

/** Local calendar date of a timestamp. */
export function dateOfTimestamp(timestamp: string): IsoDate {
  return toIsoDate(new Date(timestamp));
}

export function todayIso(): IsoDate {
  return toIsoDate(new Date());
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const result = parseIsoDate(date);
  result.setDate(result.getDate() + days);
  return toIsoDate(result);
}

/** Number of calendar days in an inclusive range. */
export function countDays(range: DateRange): number {
  return Math.round((parseIsoDate(range.to).getTime() - parseIsoDate(range.from).getTime()) / MS_PER_DAY) + 1;
}

export function isWithinRange(date: IsoDate, range: DateRange): boolean {
  return date >= range.from && date <= range.to;
}

export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return a.from <= b.to && a.to >= b.from;
}

/** All dates of an inclusive range in ascending order. */
export function eachDayOfRange(range: DateRange): IsoDate[] {
  const days: IsoDate[] = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

/** "3. 12." */
export function formatShortDate(date: IsoDate): string {
  const parsed = parseIsoDate(date);
  return `${String(parsed.getDate())}.${NBSP}${String(parsed.getMonth() + 1)}.`;
}

/** "3. 12. 2026" */
export function formatDate(date: IsoDate): string {
  return `${formatShortDate(date)}${NBSP}${String(parseIsoDate(date).getFullYear())}`;
}

/** "3. 12. – 5. 12. 2026", or a single date when the range is one day. */
export function formatDateRange(range: DateRange): string {
  return range.from === range.to ? formatDate(range.from) : `${formatShortDate(range.from)} – ${formatDate(range.to)}`;
}

/** "14:05" */
export function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
}

/** Countdown "MM:SS", or "H:MM:SS" when at least an hour remains. */
export function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours > 0 ? `${String(hours)}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}

export interface CalendarMonth {
  year: number;
  /** 0 = January. */
  month: number;
}

export function monthOf(date: IsoDate): CalendarMonth {
  const parsed = parseIsoDate(date);
  return { year: parsed.getFullYear(), month: parsed.getMonth() };
}

export function shiftMonth(value: CalendarMonth, delta: number): CalendarMonth {
  const index = value.year * 12 + value.month + delta;
  return { year: Math.floor(index / 12), month: index % 12 };
}

export function compareMonths(a: CalendarMonth, b: CalendarMonth): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

/** "Prosinec 2026" */
export function formatMonth(value: CalendarMonth): string {
  const name = MONTH_NAMES[value.month] ?? '';
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${String(value.year)}`;
}

/** Long day label for screen readers, e.g. "3. prosinec 2026". */
export function formatDayLabel(date: IsoDate): string {
  const parsed = parseIsoDate(date);
  return `${String(parsed.getDate())}. ${MONTH_NAMES[parsed.getMonth()] ?? ''} ${String(parsed.getFullYear())}`;
}

/**
 * Weeks of a month (Monday first) for a calendar grid.
 * `null` cells pad the first week.
 */
export function buildMonthGrid(value: CalendarMonth): (IsoDate | null)[] {
  const first = new Date(value.year, value.month, 1, 12);
  const leadingBlanks = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(value.year, value.month + 1, 0).getDate();
  const cells: (IsoDate | null)[] = Array.from({ length: leadingBlanks }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(toIsoDate(new Date(value.year, value.month, day, 12)));
  }
  return cells;
}

/** First and last date of a month. */
export function monthRange(value: CalendarMonth): DateRange {
  const from = toIsoDate(new Date(value.year, value.month, 1, 12));
  const to = toIsoDate(new Date(value.year, value.month + 1, 0, 12));
  return { from, to };
}

const WEEKDAY_NAMES = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'] as const;

/** "Pátek 4. 12. 2026" */
export function formatDateWithWeekday(date: IsoDate): string {
  const name = WEEKDAY_NAMES[parseIsoDate(date).getDay()] ?? '';
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${formatDate(date)}`;
}

/** "26. 11. 20:14" – time stamp of a chat message. */
export function formatTimestamp(timestamp: string): string {
  return `${formatShortDate(dateOfTimestamp(timestamp))} ${formatTime(timestamp)}`;
}

/** Whole days from `today` until `date` (0 = today, negative = in the past). */
export function daysUntil(date: IsoDate, today: IsoDate): number {
  return countDays({ from: today, to: date }) - 1;
}
