import type { ReviewInput, ReviewResult } from '../types/review.ts';
import { mockServer } from './mock/mockServer.ts';
import { mockRequest } from './mock/mockTransport.ts';

/*
 * Blind rating after a loan (UC8). The counterpart sees a review only once both parties rated,
 * or when the rating window has passed.
 */

/** API: POST /api/loans/:loanId/reviews  body: ReviewInput – 409 ALREADY_RATED / RATING_WINDOW_CLOSED. */
export function submitReview(loanId: string, input: ReviewInput): Promise<ReviewResult> {
  return mockRequest(() => mockServer.submitReview(loanId, input));
}
