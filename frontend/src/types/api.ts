/** Machine-readable error codes returned by the backend API. */
export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'ACCOUNT_NOT_VERIFIED'
  | 'VALIDATION_FAILED'
  | 'ITEM_UNAVAILABLE'
  | 'DATES_UNAVAILABLE'
  | 'DATES_TEMPORARILY_LOCKED'
  | 'MAX_DURATION_EXCEEDED'
  | 'LOCK_EXPIRED'
  | 'LOAN_CONFLICT'
  | 'INVALID_STATE'
  /** Optimistic versioning: the record changed since the client loaded it. */
  | 'STALE_VERSION'
  /** The item is still lent to the previous borrower and cannot be handed over. */
  | 'ITEM_STILL_LENT'
  | 'QUIET_HOURS'
  /** A newer handover proposal replaced the one being confirmed. */
  | 'PROPOSAL_OUTDATED'
  | 'CONVERSATION_CLOSED'
  | 'INVALID_IMAGE'
  | 'IMAGE_TOO_LARGE'
  /** The user already rated this loan (UC8). */
  | 'ALREADY_RATED'
  | 'RATING_WINDOW_CLOSED'
  | 'APPEAL_WINDOW_CLOSED'
  /** An administrator cannot arbitrate a dispute they take part in (UC10). */
  | 'CONFLICT_OF_INTEREST'
  | 'UNKNOWN';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}
