import type { ReviewInput, ReviewResult, Review } from '../../../types/review.ts';
import { todayIso } from '../../../utils/date.ts';
import { isValidStarCount, MAX_REVIEW_LENGTH } from '../../../utils/ratingPolicy.ts';
import { findParticipantLoan } from './access.ts';
import { recordSystemEvent } from './conversationLog.ts';
import { requireText } from './inputValidation.ts';
import { participantUserId } from './loanViews.ts';
import { publishReview, reviewsOfLoan, reviewStateOf } from './reviews.ts';
import { conflict, invalidInput } from './serverErrors.ts';
import { nextId, nowIso, state } from './serverState.ts';

/* UC8 – blind rating of the other party after the loan. */

export const reviewApi = {
  /**
   * One review per party and loan; the check and the write run in one request, so a double
   * submit (two tabs) stores a single review. The second review of a pair publishes both at once.
   */
  submitReview(loanId: string, input: ReviewInput): ReviewResult {
    const participant = findParticipantLoan(loanId);
    const { loan, item } = participant;
    const authorId = participantUserId(participant);
    const reviewState = reviewStateOf(loan, authorId, todayIso());
    if (!reviewState) throw conflict('INVALID_STATE', 'The loan has not ended yet');
    if (reviewState.myReview) throw conflict('ALREADY_RATED', 'The loan is already rated');
    if (!reviewState.isOpen) throw conflict('RATING_WINDOW_CLOSED', 'The rating window has passed');
    if (!isValidStarCount(input.stars)) throw invalidInput('Stars must be a whole number from 1 to 5');
    const comment = requireText(input.comment, MAX_REVIEW_LENGTH, false);

    const review: Review = {
      id: nextId('review'),
      loanId: loan.id,
      authorId,
      subjectId: authorId === loan.borrowerId ? item.ownerId : loan.borrowerId,
      stars: input.stars,
      comment,
      createdAt: nowIso(),
      publishedAt: null,
    };
    state.db.reviews.push(review);

    const hidden = reviewsOfLoan(loan.id).filter((candidate) => candidate.publishedAt === null);
    const isPairComplete = reviewsOfLoan(loan.id).length === 2;
    if (isPairComplete) {
      hidden.forEach(publishReview);
      recordSystemEvent(loan.id, { type: 'REVIEWS_PUBLISHED' });
    }
    return { review, isPublished: isPairComplete };
  },
};
