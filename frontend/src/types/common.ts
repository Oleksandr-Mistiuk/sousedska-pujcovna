/** Calendar date in ISO format `YYYY-MM-DD` (no time, no timezone). */
export type IsoDate = string;

/** Full timestamp in ISO 8601 format. */
export type IsoDateTime = string;

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}
