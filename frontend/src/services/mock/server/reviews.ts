import type { IsoDate } from '../../../types/common.ts';
import type { Loan, LoanStatus } from '../../../types/loan.ts';
import type { LoanReviewState, Review } from '../../../types/review.ts';
import { dateOfTimestamp } from '../../../utils/date.ts';
import { addToAverage, ratingDeadline } from '../../../utils/ratingPolicy.ts';
import { findUser } from './access.ts';
import { nowIso, state } from './serverState.ts';

/* Blind rating after a loan (UC8): hidden until both parties rated or the window passed. */

/** Loan states after which the parties rate each other. */
const RATED_STATUSES: readonly LoanStatus[] = ['RETURNED', 'RESOLVED'];

export function reviewsOfLoan(loanId: string): Review[] {
  return state.db.reviews.filter((review) => review.loanId === loanId);
}

/** Last day of the rating window, \`null\` while the loan has not ended yet. */
export function ratingDeadlineOf(loan: Loan): IsoDate | null {
  if (!RATED_STATUSES.includes(loan.status) || loan.returnedAt === null) return null;
  return ratingDeadline(dateOfTimestamp(loan.returnedAt));
}

export function reviewStateOf(loan: Loan, userId: string, today: IsoDate): LoanReviewState | null {
  const deadline = ratingDeadlineOf(loan);
  if (deadline === null) return null;
  const reviews = reviewsOfLoan(loan.id);
  const counterpartReview = reviews.find((review) => review.authorId !== userId) ?? null;
  return {
    deadline,
    isOpen: today <= deadline,
    myReview: reviews.find((review) => review.authorId === userId) ?? null,
    counterpartReview: counterpartReview?.publishedAt ? counterpartReview : null,
    hasCounterpartRated: counterpartReview !== null,
  };
}

/** Makes the review visible to its subject and adds it to the subject's average rating. */
export function publishReview(review: Review): void {
  review.publishedAt = nowIso();
  const subject = findUser(review.subjectId);
  subject.rating = addToAverage(subject.rating, subject.reviewCount, review.stars);
  subject.reviewCount += 1;
}
