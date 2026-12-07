/** Machine-readable error codes returned by the backend API. */
export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'ITEM_UNAVAILABLE'
  | 'DATES_UNAVAILABLE'
  | 'DATES_TEMPORARILY_LOCKED'
  | 'MAX_DURATION_EXCEEDED'
  | 'LOCK_EXPIRED'
  | 'LOAN_CONFLICT'
  | 'INVALID_STATE'
  | 'UNKNOWN';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}
