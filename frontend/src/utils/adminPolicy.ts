import type { AdminCandidacy, CandidacyCriterion, GlobalReviewReason } from '../types/community.ts';
import type { IsoDateTime } from '../types/common.ts';
import { addHours } from './disputePolicy.ts';

/* Local administrators of a building (UC15); shared by the profile screen and the server. */

/** A building has one to three local administrators. */
export const MAX_LOCAL_ADMINS = 3;
export const MIN_COMPLETED_LOANS_FOR_ADMIN = 3;
export const MIN_RATING_FOR_ADMIN = 4.5;
/** Without a decision of a local administrator, the candidacy goes to the global administrator. */
export const CANDIDACY_REVIEW_DAYS = 30;

export interface CandidateFacts {
  isVerified: boolean;
  completedLoans: number;
  rating: number | null;
  /** Disputes decided against the resident as a borrower. */
  lostDisputes: number;
  adminCount: number;
}

/** Conditions of an application, in the order the profile shows them. */
export function evaluateCandidacy(facts: CandidateFacts): CandidacyCriterion[] {
  return [
    { kind: 'VERIFIED', isMet: facts.isVerified, actual: null },
    {
      kind: 'COMPLETED_LOANS',
      isMet: facts.completedLoans >= MIN_COMPLETED_LOANS_FOR_ADMIN,
      actual: facts.completedLoans,
    },
    { kind: 'RATING', isMet: (facts.rating ?? 0) >= MIN_RATING_FOR_ADMIN, actual: facts.rating },
    { kind: 'NO_LOST_DISPUTES', isMet: facts.lostDisputes === 0, actual: facts.lostDisputes },
    { kind: 'ADMIN_CAPACITY', isMet: facts.adminCount < MAX_LOCAL_ADMINS, actual: facts.adminCount },
  ];
}

export function candidacyReviewDeadline(candidacy: Pick<AdminCandidacy, 'createdAt'>): IsoDateTime {
  return addHours(candidacy.createdAt, CANDIDACY_REVIEW_DAYS * 24);
}

/**
 * Why the global administrator decides a pending application: the building has no local administrator,
 * or none decided within the review period. `null` = the local administrators decide.
 */
export function globalReviewReasonOf(
  candidacy: Pick<AdminCandidacy, 'createdAt' | 'origin'>,
  adminCount: number,
  now: IsoDateTime,
): GlobalReviewReason | null {
  if (candidacy.origin !== 'APPLICATION') return null;
  if (adminCount === 0) return 'NO_LOCAL_ADMIN';
  return candidacyReviewDeadline(candidacy) <= now ? 'LOCAL_ADMIN_INACTIVE' : null;
}
