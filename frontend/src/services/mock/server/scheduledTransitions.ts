import { dateOfTimestamp, todayIso } from '../../../utils/date.ts';
import { addHours, LOCAL_DECISION_DEADLINE_HOURS } from '../../../utils/disputePolicy.ts';
import { ratingDeadline } from '../../../utils/ratingPolicy.ts';
import { touchRecord } from './access.ts';
import { recordSystemEvent } from './conversationLog.ts';
import { escalateDispute } from './disputes.ts';
import { publishReview } from './reviews.ts';
import { nowIso, state } from './serverState.ts';

/*
 * Changes driven by the clock rather than by a user. The real backend runs them in a scheduler;
 * the mock applies them lazily at the start of every request (like the lazy expiry of TTL locks).
 */

/** A running loan past its return date becomes overdue (UC6/UC7). */
function markOverdueLoans(today: string): void {
  for (const loan of state.db.loans) {
    if (loan.status === 'ACTIVE' && loan.to < today) {
      touchRecord(loan, { status: 'OVERDUE' });
      recordSystemEvent(loan.id, { type: 'LOAN_OVERDUE' });
    }
  }
}

/** A lone review is published once the rating window has passed (UC8). */
function publishExpiredReviews(today: string): void {
  for (const review of state.db.reviews) {
    if (review.publishedAt !== null) continue;
    const returnedAt = state.db.loans.find((loan) => loan.id === review.loanId)?.returnedAt;
    if (returnedAt && today > ratingDeadline(dateOfTimestamp(returnedAt))) publishReview(review);
  }
}

/** A local arbiter who does not decide in time loses the dispute to the global level (UC10). */
function escalateInactiveArbitrations(now: string): void {
  for (const dispute of state.db.disputes) {
    if (
      dispute.status === 'IN_REVIEW_LOCAL' &&
      dispute.assignedAt !== null &&
      addHours(dispute.assignedAt, LOCAL_DECISION_DEADLINE_HOURS) <= now
    ) {
      escalateDispute(dispute, 'LOCAL_ADMIN_INACTIVE', '', null);
    }
  }
}

export function applyScheduledTransitions(): void {
  const today = todayIso();
  markOverdueLoans(today);
  publishExpiredReviews(today);
  escalateInactiveArbitrations(nowIso());
}
