/* Limits of the building settings a local administrator manages (UC13), shared by the UI and the server. */

/** Loan length limits offered in the house rules form, in days. */
export const LOAN_DAYS_LIMIT_OPTIONS = [3, 5, 7, 10, 14, 21, 30] as const;

/** Highest deposit limit a building can set, in CZK. */
export const DEPOSIT_LIMIT_CEILING = 50_000;

export const MAX_HOUSE_RULES_TEXT_LENGTH = 4000;
export const MAX_CATEGORY_NAME_LENGTH = 40;
export const MAX_MODERATION_REASON_LENGTH = 300;

/** Recommended deposit preselected for a new category. */
export const DEFAULT_RECOMMENDED_DEPOSIT = 2000;

export function isLoanDaysLimit(value: number): boolean {
  return LOAN_DAYS_LIMIT_OPTIONS.some((option) => option === value);
}

export function isDepositAmount(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= DEPOSIT_LIMIT_CEILING;
}
