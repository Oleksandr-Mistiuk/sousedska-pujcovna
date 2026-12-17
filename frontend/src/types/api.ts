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
  /** The offer's deposit or loan length is above the limits of the house rules (UC11–UC13). */
  | 'HOUSE_RULES_EXCEEDED'
  /** The chosen category was deleted meanwhile (UC11, UC13). */
  | 'CATEGORY_REMOVED'
  | 'CATEGORY_EXISTS'
  /** A category with offers cannot be deleted (UC13). */
  | 'CATEGORY_NOT_EMPTY'
  /** Another account already uses the e-mail address (UC14). */
  | 'EMAIL_TAKEN'
  /** The e-mail address is blocked by the global administrator. */
  | 'ACCOUNT_BLOCKED'
  /** The invite code of the building is wrong or was replaced by a new one (UC14). */
  | 'INVALID_INVITE_CODE'
  /** The resident does not meet the conditions for becoming a local administrator (UC15). */
  | 'CANDIDACY_CRITERIA_NOT_MET'
  /** The resident already has a candidacy or nomination waiting for a decision (UC15). */
  | 'CANDIDACY_PENDING'
  /** The building already has the maximum number of local administrators (UC15). */
  | 'ADMIN_CAPACITY_REACHED'
  /** A resident with running loans or requests cannot be deactivated (UC16). */
  | 'USER_HAS_OPEN_LOANS'
  /** The e-mail address or IP range is already blocked. */
  | 'BLOCK_EXISTS'
  | 'UNKNOWN';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}
