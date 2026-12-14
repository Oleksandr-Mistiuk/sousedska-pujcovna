import type { IsoDate, IsoDateTime } from './common.ts';

/**
 * Rating of one party of a loan by the other one (UC8). It is blind: the subject sees it only
 * once both parties rated, or when the rating window has passed.
 */
export interface Review {
  id: string;
  loanId: string;
  authorId: string;
  subjectId: string;
  /** 1–5 stars. */
  stars: number;
  comment: string;
  createdAt: IsoDateTime;
  /** `null` while the review is hidden from its subject. */
  publishedAt: IsoDateTime | null;
}

/** Rating of a finished loan from the point of view of one participant. */
export interface LoanReviewState {
  /** Last day on which the participant can still rate. */
  deadline: IsoDate;
  isOpen: boolean;
  /** Always visible to its author. */
  myReview: Review | null;
  /** The counterpart's review – only once it is published. */
  counterpartReview: Review | null;
  /** The counterpart already rated (the content stays hidden until publication). */
  hasCounterpartRated: boolean;
}

export interface ReviewInput {
  stars: number;
  comment: string;
}

export interface ReviewResult {
  review: Review;
  /** `true` when this review completed the pair and both were published. */
  isPublished: boolean;
}
