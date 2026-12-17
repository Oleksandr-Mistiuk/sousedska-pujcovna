import type { ProblemKind } from '../types/dispute.ts';

/* Rules of damage reports and arbitration (UC9, UC10), shared by the UI and the server. */

/** A local decision can be appealed to the global administrator for this long. */
export const APPEAL_WINDOW_HOURS = 48;

/** A local administrator who does not decide in time loses the dispute to the global level. */
export const LOCAL_DECISION_DEADLINE_HOURS = 72;

/** The claimed and the awarded amounts move in steps of this many CZK. */
export const CLAIM_STEP_CZK = 50;

export const MAX_DISPUTE_PHOTOS = 3;
export const MAX_DISPUTE_TEXT_LENGTH = 1000;

const MS_PER_HOUR = 3_600_000;

/** Photos are the main evidence of damage; a late return needs none. */
export function arePhotosRequired(kind: ProblemKind): boolean {
  return kind !== 'LATE_RETURN';
}

/** Pre-filled claim: half of the deposit, rounded to the claim step. */
export function suggestedClaim(deposit: number): number {
  return Math.round(deposit / 2 / CLAIM_STEP_CZK) * CLAIM_STEP_CZK;
}

export function isValidClaim(amount: number, deposit: number): boolean {
  return Number.isInteger(amount) && amount > 0 && amount <= deposit;
}

/** The arbiter can award anything from nothing to the whole deposit. */
export function isValidAward(amount: number, deposit: number): boolean {
  return Number.isInteger(amount) && amount >= 0 && amount <= deposit;
}

/** Time stamp `hours` after `timestamp`. */
export function addHours(timestamp: string, hours: number): string {
  return new Date(Date.parse(timestamp) + hours * MS_PER_HOUR).toISOString();
}
